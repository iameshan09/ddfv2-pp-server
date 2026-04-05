import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { VaultItemService } from './vault-item.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { EventPatterns } from 'src/common/enums/event-patterns.enum';
import VaultItemDto from './dtos/vault-item.dto';
import { IdIncludedParamDto } from 'src/common/dtos/param.id.dto';
import { Response } from 'express';
import { AuthenticatedRequest } from 'src/common/interfaces/requests.interfaces';
import GetVaultItemsQueryDto from './dtos/get-vault-items-query.dto';
import PermissionGuard from 'src/permission/guards/permission.guard';
import VaultItemsDto from './dtos/vault-items.dto';
import ModifyDocsCategoryDto from 'src/common/dtos/modify-docs-category.dto';

@Controller('vault-item')
export class VaultItemController {
  constructor(private readonly service: VaultItemService) {}

  @MessagePattern(EventPatterns.VAULT_ITEM_ADD)
  async handleUserEnrolment(@Payload() payload: VaultItemsDto) {
    return this.service.create(payload);
  }

  @UseGuards(PermissionGuard)
  @Get()
  async getVaultItems(
    @Req() req: AuthenticatedRequest,
    @Query() query: GetVaultItemsQueryDto,
  ) {
    return this.service.getVaultItems(req, query);
  }

  @UseGuards(PermissionGuard)
  @Get(':id')
  async getDoc(
    @Req() req: AuthenticatedRequest,
    @Param() param: IdIncludedParamDto,
    @Res() res: Response,
  ) {
    const { payload, buffer } = await this.service.getDoc(req, param.id);
    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename=preview.pdf',
      'Content-Length': buffer?.length,
      payload: JSON.stringify(payload),
    });
    res.end(buffer);
  }

  @UseGuards(PermissionGuard)
  @Get('/category/:id')
  async getDocsByCategory(
    @Req() req: AuthenticatedRequest,
    @Param() param: IdIncludedParamDto,
    @Query() query: GetVaultItemsQueryDto,
  ) {
    return this.service.getDocsByCategory(req, query, param.id);
  }

  @UseGuards(PermissionGuard)
  @Patch('categorization')
  async modifyDocsCategory(
    @Req() req: AuthenticatedRequest,
    @Body() body: ModifyDocsCategoryDto,
  ) {
    return this.service.modifyDocsCategory(req, body);
  }

  @UseGuards(PermissionGuard)
  @Get('share-metadata/:id')
  async getDocShareMetaData(
    @Req() req: AuthenticatedRequest,
    @Param() params: IdIncludedParamDto,
  ) {
    return await this.service.getDocShareMetaData(req, params.id);
  }
}
