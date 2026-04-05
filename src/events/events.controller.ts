import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern } from '@nestjs/microservices';

@Controller('events')
export class EventsController {

    @EventPattern('test_event')
    handleTestEvent(data: any) {
        console.log('Received test_event with data:', data);
    }

    @MessagePattern('get_user')
    handleGetUser(data: { userId: string }) {
        console.log('Received get_user request for userId:', data.userId);
        return { userId: data.userId, name: 'John Doe' };
    }
}
