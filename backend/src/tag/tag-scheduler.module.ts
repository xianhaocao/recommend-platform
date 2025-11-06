import { Module } from '@nestjs/common';
import { TagModule } from './tag.module';
import { TagSchedulerService } from './tag-scheduler.service';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [ScheduleModule.forRoot(), TagModule],
  providers: [TagSchedulerService],
})
export class TagSchedulerModule {}