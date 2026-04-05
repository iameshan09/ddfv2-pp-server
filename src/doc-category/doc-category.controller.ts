import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { DocCategoryService } from './doc-category.service';
import CreateDocCategoryDto from './dtos/create-doc-category.dto';
import { RequiredPermissions } from 'src/permission/permission.decorator';
import { Permission } from 'src/permission/generated/permissions.enum';
import { IdIncludedParamDto } from 'src/common/dtos/param.id.dto';
import { AuthenticatedRequest } from 'src/common/interfaces/requests.interfaces';
import PermissionGuard from 'src/permission/guards/permission.guard';

@Controller('doc-category')
export class DocCategoryController {
  constructor(private readonly docCategoryService: DocCategoryService) {}

  @UseGuards(PermissionGuard)
  @RequiredPermissions(Permission.DOC_READ)
  @Post()
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() body: CreateDocCategoryDto,
  ) {
    return this.docCategoryService.create(req, body);
  }

  @UseGuards(PermissionGuard)
  @RequiredPermissions(Permission.DOC_READ)
  @Patch(':id')
  async update(
    @Req() req: AuthenticatedRequest,
    @Param() param: IdIncludedParamDto,
    @Body() body: CreateDocCategoryDto,
  ) {
    return this.docCategoryService.update(req, param.id, body);
  }

  @UseGuards(PermissionGuard)
  @RequiredPermissions(Permission.DOC_READ)
  @Get()
  async getAll(@Req() req: AuthenticatedRequest) {
    return this.docCategoryService.getAll(req);
  }
}
