import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserModule } from './user/user.module';
import { PostModule } from './post/post.module';
import { BehaviorModule } from './behavior/behavior.module';
import { RecommendationModule } from './recommendation/recommendation.module';
import { SocialGraphModule } from './social-graph/social-graph.module';
import { TagModule } from './tag/tag.module';
import { TagSchedulerModule } from './tag/tag-scheduler.module';

@Module({
  imports: [
    ConfigModule.forRoot(),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      playground: true,
    }),
    UserModule,
    PostModule,
    BehaviorModule,
    RecommendationModule,
    SocialGraphModule,
    TagModule,
    TagSchedulerModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
