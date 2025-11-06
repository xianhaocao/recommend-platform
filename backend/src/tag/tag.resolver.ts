import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { TagService } from './tag.service';
import { Tag } from './tag.entity';

@Resolver(() => Tag)
export class TagResolver {
  constructor(private readonly tagService: TagService) {}

  @Mutation(() => Tag)
  async createOrUpdateTag(@Args('name') name: string): Promise<Tag> {
    return this.tagService.createOrUpdateTag(name);
  }

  @Query(() => [Tag])
  async getAllTags(): Promise<Tag[]> {
    return this.tagService.getAllTags();
  }

  @Query(() => [Tag])
  async getTagsByCluster(@Args('clusterId', { type: () => Int }) clusterId: number): Promise<Tag[]> {
    return this.tagService.getTagsByCluster(clusterId);
  }

  @Query(() => [Tag])
  async recommendTags(
    @Args('content') content: string,
    @Args('topN', { type: () => Int, nullable: true }) topN?: number,
  ): Promise<Tag[]> {
    return this.tagService.recommendTags(content, topN);
  }

  @Mutation(() => Boolean)
  async updateClusters(@Args('k', { type: () => Int, nullable: true }) k?: number): Promise<boolean> {
    await this.tagService.updateClusters(k);
    return true;
  }

  @Query(() => String)
  async getTagVisualizationData(): Promise<string> {
    const data = await this.tagService.getTagVisualizationData();
    return JSON.stringify(data);
  }
}