import { ObjectType, Field, Int } from '@nestjs/graphql';
import { User } from './user.entity';

@ObjectType()
export class UserRelation {
  @Field(() => Int)
  id: number;

  @Field(() => User)
  fromUser: User;

  @Field(() => Int)
  fromUserId: number;

  @Field(() => User)
  toUser: User;

  @Field(() => Int)
  toUserId: number;

  @Field(() => String)
  relationType: 'follow' | 'friend';

  @Field(() => Date)
  createdAt: Date;
}