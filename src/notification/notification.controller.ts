import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import NotificationService from 'src/common/services/notification/notification.service';
import GetNotificationsDto from './dtos/get.dto';
import PermissionGuard from 'src/permission/guards/permission.guard';
import ReadNotificationsDto from './dtos/read.dto';
import { AuthenticatedRequest } from 'src/common/interfaces/requests.interfaces';

@Controller('notification')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @UseGuards(PermissionGuard)
  @Get()
  async getNotifications(
    @Req() req: AuthenticatedRequest,
    @Query() query: GetNotificationsDto,
  ) {
    return this.notificationService.getNotifications(
      req,
      Number(query.skip),
      Number(query.limit),
    );
  }

  @UseGuards(PermissionGuard)
  @Patch('read')
  async readNotifications(
    @Req() req: AuthenticatedRequest,
    @Body() body: ReadNotificationsDto,
  ) {
    return this.notificationService.readNotifications(req.user._id, body.ids);
  }

  @Get(':fcm')
  async testFirebaseNotification(@Param() param: { fcm: string }) {
    return await this.notificationService.send({
      title: 'Testing',
      body: 'This is Testing Message From System',
      token: param.fcm,
    });
  }
}
