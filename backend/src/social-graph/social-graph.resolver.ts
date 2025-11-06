import { Resolver, Mutation, Args, Query, Int } from '@nestjs/graphql';
import { SocialGraphService } from './social-graph.service';

@Resolver()
export class SocialGraphResolver {
  constructor(private readonly socialGraphService: SocialGraphService) {}

  @Mutation(() => Boolean)
  async followUser(
    @Args('fromUserId', { type: () => Int }) fromUserId: number,
    @Args('toUserId', { type: () => Int }) toUserId: number,
  ): Promise<boolean> {
    await this.socialGraphService.followUser(fromUserId, toUserId);
    return true;
  }

  @Mutation(() => Boolean)
  async unfollowUser(
    @Args('fromUserId', { type: () => Int }) fromUserId: number,
    @Args('toUserId', { type: () => Int }) toUserId: number,
  ): Promise<boolean> {
    await this.socialGraphService.unfollowUser(fromUserId, toUserId);
    return true;
  }

  @Query(() => [Int])
  async getFollowing(@Args('userId', { type: () => Int }) userId: number): Promise<number[]> {
    return this.socialGraphService.getFollowing(userId);
  }

  @Query(() => [Int])
  async getFollowers(@Args('userId', { type: () => Int }) userId: number): Promise<number[]> {
    return this.socialGraphService.getFollowers(userId);
  }

  @Query(() => [Int])
  async getFriends(@Args('userId', { type: () => Int }) userId: number): Promise<number[]> {
    return this.socialGraphService.getFriends(userId);
  }

  @Query(() => [Int])
  async bfs(
    @Args('userId', { type: () => Int }) userId: number,
    @Args('depth', { type: () => Int, nullable: true }) depth?: number,
  ): Promise<number[]> {
    return this.socialGraphService.bfs(userId, depth);
  }

  @Query(() => [Int])
  async dfs(
    @Args('userId', { type: () => Int }) userId: number,
    @Args('depth', { type: () => Int, nullable: true }) depth?: number,
  ): Promise<number[]> {
    return this.socialGraphService.dfs(userId, depth);
  }

  @Query(() => [Int])
  async getSecondDegreeConnections(@Args('userId', { type: () => Int }) userId: number): Promise<number[]> {
    return this.socialGraphService.getSecondDegreeConnections(userId);
  }
}