import { Module } from '@nestjs/common';
import { RedisModule } from '@nestjs-modules/ioredis';
import { SocialGraphService } from './social-graph.service';

@Module({
  imports: [
    RedisModule.forRoot({
      config: {
        host: 'localhost',
        port: 6379,
        db: 0,
      },
    }),
  ],
  providers: [SocialGraphService],
  exports: [SocialGraphService],
})
export class SocialGraphModule {}