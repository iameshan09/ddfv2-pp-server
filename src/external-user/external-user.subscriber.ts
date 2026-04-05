import { Controller } from "@nestjs/common";
import { ExternalUserService } from "./external-user.service";
import { WinstonLoggerService } from "src/common/services/winston-logger.service";
import { MessagePattern } from "@nestjs/microservices";
import { ExternalUserEnrolmentMessageDataPayload } from "./interfaces/register.interface";
import { ExternalUserEvents } from "./enum/events";

@Controller()
export class ExternalUserSubscriber {
    constructor(
        private readonly service: ExternalUserService,
        private readonly logger: WinstonLoggerService
    ) {
        this.logger.setContext(ExternalUserSubscriber.name);
    }

    @MessagePattern(ExternalUserEvents.EXTERNAL_USER_ENROLEMENT)
    async handleUserEnrolment(data: ExternalUserEnrolmentMessageDataPayload): Promise<boolean> {
        await this.service.inviteUserToVaultPlatform(data.email);
        return true;
    }
}
