import { Resolver, Query, Mutation, Args, ResolveField, Parent } from '@nestjs/graphql';
import { Inject } from '@nestjs/common';
import { User } from './user.entity';
import { UserService } from './user.service';
import * as DataLoader from 'dataloader';
import { Post } from '../post/post.entity';

@Resolver(() => User)
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @ResolveField(() => [Post])
  async posts(@Parent() user: User, @Inject('POSTS_BY_USER_LOADER') postsByUserLoader: DataLoader<number, Post[]>) {
    return postsByUserLoader.load(user.id);
  }

  @Query(() => [User])
  users() {
    return this.userService.findAll();
  }

  @Mutation(() => User)
  createUser(
    @Args('username') username: string,
    @Args('email') email: string,
    @Args('password') password: string,
  ) {
    return this.userService.create(username, email, password);
  }
}