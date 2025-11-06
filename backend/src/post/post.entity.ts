import { ObjectType, Field, Int } from '@nestjs/graphql';
import { User } from '../user/user.entity';
import { Tag } from '../tag/tag.entity';

@ObjectType()
export class Post {
  @Field(() => Int)
  id: number;

  @Field()
  title: string;

  @Field()
  content: string;

  @Field(() => Int)
  likes: number;

  @Field(() => User)
  author: User;

  @Field(() => [Tag])
  tags: Tag[];
}