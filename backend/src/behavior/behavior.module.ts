import { Module } from '@nestjs/common';
import { BehaviorResolver } from './behavior.resolver';
import { BehaviorService } from './behavior.service';

@Module({
  providers: [BehaviorResolver, BehaviorService],
  exports: [BehaviorService],
})
export class BehaviorModule {}