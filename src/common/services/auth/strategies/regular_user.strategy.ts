import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import AuthStrategyEnum from "src/common/enums/auth_strategy.enum";
import { AuthService } from "../auth.service";
import { ConfigService } from "@nestjs/config";
import { AuthenticateUserJwtPayload } from "src/common/interfaces/authenticate-user-req.interface";
import { AuthenticatedUser } from "src/common/interfaces/auth-module.interfaces";

@Injectable()
export class RegularUserStrategy extends PassportStrategy(
    Strategy,
    AuthStrategyEnum.REGULAR_USER,
) {
    constructor(
        private readonly config: ConfigService,
        private readonly service: AuthService
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            secretOrKey: config.get<string>('JWT_SECRET') as string,
        })
    }

    async validate(payload: AuthenticateUserJwtPayload): Promise<AuthenticatedUser> {
        if (!payload) {
            throw new UnauthorizedException('Invalid token');
        }
        return this.service.validate(payload);
    }
}