import { Module } from '@nestjs/common';
import { RecommendationService } from './recommendation.service';
import { RecommendationResolver } from './recommendation.resolver';
import { BehaviorModule } from '../behavior/behavior.module';
import { PostModule } from '../post/post.module';

@Module({
  imports: [BehaviorModule, PostModule],
  providers: [RecommendationService, RecommendationResolver],
  exports: [RecommendationService],
})
export class RecommendationModule {}