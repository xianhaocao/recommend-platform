import { Resolver, Mutation, Args, Int } from '@nestjs/graphql';
import { BehaviorService } from './behavior.service';
import { UserBehavior } from './behavior.entity';

@Resolver(() => UserBehavior)
export class BehaviorResolver {
  constructor(private readonly behaviorService: BehaviorService) {}

  @Mutation(() => UserBehavior)
  async recordBehavior(
    @Args('userId', { type: () => Int }) userId: number,
    @Args('postId', { type: () => Int }) postId: number,
    @Args('behaviorType') behaviorType: 'like' | 'comment' | 'view' | 'share',
  ): Promise<UserBehavior> {
    return this.behaviorService.recordBehavior(userId, postId, behaviorType);
  }
}