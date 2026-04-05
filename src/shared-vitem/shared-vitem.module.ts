import { Module } from '@nestjs/common';
import { SharedVitemService } from './shared-vitem.service';
import { SharedVitemController } from './shared-vitem.controller';

@Module({
  controllers: [SharedVitemController],
  providers: [SharedVitemService],
})
export class SharedVitemModule {}
