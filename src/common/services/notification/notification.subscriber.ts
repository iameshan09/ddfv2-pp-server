import { Controller } from "@nestjs/common";
import { WinstonLoggerService } from "../winston-logger.service";
import { EventPattern, Payload } from "@nestjs/microservices";
import { EventPatterns } from "src/common/enums/event-patterns.enum";
import { UserSessionHelperService } from "../helpers/user-session-helper.service";
import { FcmNotificationBody, NotificationBody } from "src/common/interfaces/notification.interfaces";
import expireIns from "src/common/constants/expires-ins";
import { toObjectId } from "src/utils/string.utils";
import { StringValue } from "ms";
import NotificationService from "./notification.service";

@Controller()
export class NotificationSubscriber {
    constructor(
        private readonly logger: WinstonLoggerService,
        private readonly sessionHelper: UserSessionHelperService,
        private readonly service: NotificationService
    ) {
        this.logger.setContext(NotificationSubscriber.name);
    }

    @EventPattern(EventPatterns.SYSTEM_NOTIFICATION_SEND_STORE)
    async handleSystemNotificationSendStore(@Payload() data: NotificationBody) {
        this.logger.log(`Received event: ${EventPatterns.SYSTEM_NOTIFICATION_SEND_STORE}`, JSON.stringify(data));
        await this.processNotificationSending(data);
        await this.processNotificationStoring(data);
        return;
    }


    private async processNotificationSending(data: NotificationBody) {
        const sessions = await this.sessionHelper.getFCMsupportedSessions(toObjectId(data.to), expireIns.externalUserSession as StringValue);
        for (const session of sessions) {
            if (!session.fcm) continue;
            const payload: FcmNotificationBody = {
                title: data.title,
                body: data.message,
                token: session.fcm
            }
            await this.service.send(payload);
        }
    }

    private async processNotificationStoring(data: NotificationBody) {
        await this.service.store(data);
    }
}