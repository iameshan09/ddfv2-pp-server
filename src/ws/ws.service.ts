import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';
import { JwtPayload } from 'src/common/interfaces/auth/jwt.interfaces';
import RbacUserJwtPayload from 'src/common/interfaces/rbac_user_jwt_payload.interface';
import { WinstonLoggerService } from 'src/common/services/winston-logger.service';

@Injectable()
export class WsService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly logger: WinstonLoggerService,
  ) {}

  authorizedClient(client: Socket): RbacUserJwtPayload | null {
    try {
      const token = client.handshake.auth?.token;
      if (!token) {
        throw new Error('No token provided');
      }
      return this.jwtService.verify<RbacUserJwtPayload>(token);
    } catch (err) {
      this.logger.error('WebSocket authorization error', err);
      return null;
    }
  }
}
