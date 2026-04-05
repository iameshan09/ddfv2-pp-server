import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { SharedVitemService } from './shared-vitem.service';
import PermissionGuard from 'src/permission/guards/permission.guard';
import { AuthenticatedRequest } from 'src/common/interfaces/requests.interfaces';
import PublishDocumentInvitationDto from './dto/publish.dto';
import TokenIncludedParamDto from 'src/common/dtos/param.token.dto';
import { InvitationAccessDto, ShareDocumentDto } from './types/access.dto';
import { Response } from 'express';

@Controller('shared-vitem')
export class SharedVitemController {
  constructor(private readonly sharedVitemService: SharedVitemService) {}

  @UseGuards(PermissionGuard)
  @Post()
  async publishDocumentShareInvitation(
    @Req() req: AuthenticatedRequest,
    @Body() body: PublishDocumentInvitationDto,
  ) {
    return this.sharedVitemService.publishInvitation(req, body);
  }

  @Get(':token')
  async getInvitation(@Param() param: TokenIncludedParamDto) {
    return this.sharedVitemService.getInvitationData(param.token);
  }

  @Get('request/grant/:token')
  async requestGrantAccess(@Param() param: TokenIncludedParamDto) {
    return this.sharedVitemService.processRequestGrant(param.token);
  }

  @Patch('verify/grant/:token')
  async verifyGrantAccess(
    @Param() param: TokenIncludedParamDto,
    @Body() body: InvitationAccessDto,
  ) {
    return this.sharedVitemService.verifyAccessGrant(param.token, body);
  }

  @Patch('view/:token')
  async getDoc(
    @Param() param: TokenIncludedParamDto,
    @Body() body: ShareDocumentDto,
    @Res() res: Response,
  ) {
    const { payload, buffer } = await this.sharedVitemService.viewSharedDoc(
      param.token,
      body,
    );
    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename=preview.pdf',
      'Content-Length': buffer?.length,
      payload: JSON.stringify(payload),
    });
    res.end(buffer);
  }
}
