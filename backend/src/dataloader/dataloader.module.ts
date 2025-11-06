import { Module, Global } from '@nestjs/common';
import { UserService } from '../user/user.service';
import { PostService } from '../post/post.service';
import { BatchLoadFn, DataLoader } from 'dataloader';
import { User } from '../user/user.entity';
import { Post } from '../post/post.entity';

@Global()
@Module({
  providers: [
    // User DataLoader - 按ID批量加载用户
    {
      provide: 'USER_LOADER',
      useFactory: (userService: UserService) => {
        return new DataLoader<number, User | undefined>(async (userIds) => {
          const users = await userService.findAll();
          const userMap = new Map(users.map((user) => [user.id, user]));
          return userIds.map((userId) => userMap.get(userId));
        });
      },
      inject: [UserService],
    },
    // Post DataLoader - 按ID批量加载帖子
    {
      provide: 'POST_LOADER',
      useFactory: (postService: PostService) => {
        return new DataLoader<number, Post | undefined>(async (postIds) => {
          const posts = await postService.findAll();
          const postMap = new Map(posts.map((post) => [post.id, post]));
          return postIds.map((postId) => postMap.get(postId));
        });
      },
      inject: [PostService],
    },
    // 按用户ID批量加载帖子
    {
      provide: 'POSTS_BY_USER_LOADER',
      useFactory: (postService: PostService) => {
        return new DataLoader<number, Post[]>(async (userIds) => {
          const posts = await postService.findAll();
          const postsByUser = new Map<number, Post[]>();
          
          // 初始化映射
          userIds.forEach((userId) => {
            if (!postsByUser.has(userId)) {
              postsByUser.set(userId, []);
            }
          });
          
          // 分组帖子
          posts.forEach((post) => {
            const userId = post.author.id;
            if (postsByUser.has(userId)) {
              postsByUser.get(userId)?.push(post);
            }
          });
          
          return userIds.map((userId) => postsByUser.get(userId) || []);
        });
      },
      inject: [PostService],
    },
  ],
  exports: ['USER_LOADER', 'POST_LOADER', 'POSTS_BY_USER_LOADER'],
})
export class DataloaderModule {}