import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { RecommendationService } from './recommendation.service';
import { Post } from '../post/post.entity';
import { PostService } from '../post/post.service';

@Resolver(() => Post)
export class RecommendationResolver {
  constructor(
    private readonly recommendationService: RecommendationService,
    private readonly postService: PostService,
  ) {}

  @Query(() => [Post])
  async recommendForUser(
    @Args('userId', { type: () => Int }) userId: number,
    @Args('topN', { type: () => Int, nullable: true }) topN?: number,
    @Args('type', { nullable: true }) type?: 'itemcf' | 'content' | 'hybrid' | 'diverse' | 'social' | 'auto',
    @Args('diversity', { type: () => Int, nullable: true }) diversity?: number,
  ): Promise<Post[]> {
    const n = topN || 10;
    let postIds: number[];

    switch (type) {
      case 'itemcf':
        postIds = await this.recommendationService.itemCF(userId, n);
        break;
      case 'content':
        postIds = await this.recommendationService.contentBased(userId, n);
        break;
      case 'diverse':
        postIds = await this.recommendationService.diverseRecommendation(
          userId,
          n,
          diversity ? diversity / 100 : 0.5,
        );
        break;
      case 'social':
        postIds = await this.recommendationService.socialGraphBasedRecommendation(userId, n);
        break;
      case 'hybrid':
        postIds = await this.recommendationService.hybridRecommendation(userId, n);
        break;
      case 'auto':
      default:
        postIds = await this.recommendationService.getRecommendations(userId, n);
        break;
    }

    // 获取实际的帖子对象
    const allPosts = await this.postService.findAll();
    return postIds
      .map((id) => allPosts.find((post) => post.id === id))
      .filter((post): post is Post => post !== undefined);
  }
}