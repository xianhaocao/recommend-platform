import { Resolver, Query, Mutation, Args, ResolveField, Parent } from '@nestjs/graphql';
import { Inject } from '@nestjs/common';
import { Post } from './post.entity';
import { PostService } from './post.service';
import * as DataLoader from 'dataloader';
import { User } from '../user/user.entity';

@Resolver(() => Post)
export class PostResolver {
  constructor(private readonly postService: PostService) {}

  @ResolveField(() => User)
  async author(@Parent() post: Post, @Inject('USER_LOADER') userLoader: DataLoader<number, User>) {
    return userLoader.load(post.author.id);
  }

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