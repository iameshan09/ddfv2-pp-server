import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserSessionService } from './user-session.service';
import PermissionGuard from 'src/permission/guards/permission.guard';
import { UpdateFcmTokenDto } from './dtos/fcm.dtos';
import { IdIncludedParamDto } from 'src/common/dtos/param.id.dto';
import { AuthenticatedRequest } from 'src/common/interfaces/requests.interfaces';

@Controller('user-session')
export class UserSessionController {
  constructor(private readonly service: UserSessionService) {}

  @Patch('fcm')
  @UseGuards(PermissionGuard)
  async updateFcmToken(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateFcmTokenDto,
  ) {
    return await this.service.updateFcmToken(req, body);
  }

  @Get()
  @UseGuards(PermissionGuard)
  async getSession(@Req() req: AuthenticatedRequest) {
    return this.service.getSession(req);
  }

  @Patch('invalidate')
  @UseGuards(PermissionGuard)
  async invalidateSession(@Req() req: AuthenticatedRequest) {
    return this.service.invalidateSession(req);
  }
}
