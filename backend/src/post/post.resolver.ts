import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { Post } from './post.entity';
import { PostService } from './post.service';

@Resolver(() => Post)
export class PostResolver {
  constructor(private readonly postService: PostService) {}

  @Query(() => [Post])
  posts() {
    return this.postService.findAll();
  }

  @Mutation(() => Post)
  createPost(
    @Args('title') title: string,
    @Args('content') content: string,
    @Args('authorId') authorId: number,
  ) {
    return this.postService.create(title, content, authorId);
  }
}