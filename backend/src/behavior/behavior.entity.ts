import { ObjectType, Field, Int, Float } from '@nestjs/graphql';
import { User } from '../user/user.entity';
import { Post } from '../post/post.entity';

@ObjectType()
export class UserBehavior {
  @Field(() => Int)  
  id: number;

  @Field(() => User)
  user: User;

  @Field(() => Int)
  userId: number;

  @Field(() => Post)
  post: Post;

  @Field(() => Int)
  postId: number;

  @Field(() => String)
  behaviorType: 'like' | 'comment' | 'view' | 'share';

  @Field(() => Float)
  score: number;

  @Field(() => Date)
  timestamp: Date;
}