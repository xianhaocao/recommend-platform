import { ObjectType, Field, Int } from '@nestjs/graphql';
import { Post } from '../post/post.entity';

@ObjectType()
export class User {
  @Field(() => Int)
  id: number;

  @Field()
  username: string;

  @Field()
  email: string;

  @Field()
  password: string;

  @Field(() => [Post])
  posts: Post[];
}