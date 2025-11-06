import { ObjectType, Field, Int } from '@nestjs/graphql';
import { Post } from '../post/post.entity';
import { UserRelation } from './user-relation.entity';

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

  @Field(() => Int, { nullable: true })
  age?: number;

  @Field({ nullable: true })
  gender?: string;

  @Field({ nullable: true })
  location?: string;

  @Field({ nullable: true })
  occupation?: string;

  @Field(() => [String], { nullable: true })
  interests?: string[];

  @Field(() => [Post])
  posts: Post[];

  @Field(() => [UserRelation])
  following: UserRelation[];

  @Field(() => [UserRelation])
  followers: UserRelation[];

  @Field(() => [UserRelation])
  friends: UserRelation[];
}