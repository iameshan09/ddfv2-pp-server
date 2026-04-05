import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { PermissionType } from 'src/permission/generated/permissions.enum';
import { PERMISSION_KEY } from 'src/permission/permission.decorator';
import AuthStrategyEnum from 'src/common/enums/auth_strategy.enum';
import { Observable } from 'rxjs';
import { BaseUserWithPermissionGroups } from 'src/common/interfaces/base-user-schema.interfaces';

@Injectable()
export default class PermissionGuard extends AuthGuard(
  AuthStrategyEnum.REGULAR_USER,
) {
  constructor() {
    super();
  }

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    if (!user) {
      throw info;
    }

    return user;
  }
}
