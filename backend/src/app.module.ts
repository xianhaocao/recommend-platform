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
import { DataloaderModule } from './dataloader/dataloader.module';
import { ApolloServerPluginLandingPageGraphQLPlayground } from '@apollo/server-plugin-landing-page-graphql-playground';
import { createComplexityRule } from 'graphql-query-complexity';
import responseCachePlugin from '@apollo/server-plugin-response-cache';

@Module({
  imports: [
    ConfigModule.forRoot(),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      playground: true,
      plugins: [
        ApolloServerPluginLandingPageGraphQLPlayground(),
        ApolloServerPluginResponseCache({ 
          cache: 'bounded',
          ttl: 60, // 缓存时间为60秒
        }),
      ],
      buildSchemaOptions: {
        fieldMiddleware: [
          createComplexityRule({
            maximumComplexity: 10,
            variables: {},
            onComplete: (cost) => console.log('Query Cost:', cost),
            createError: (max, actual) => 
              new Error(`Query is too complex (cost: ${actual}, limit: ${max})`),
          }),
        ],
      },
    }),
    UserModule,
    PostModule,
    BehaviorModule,
    RecommendationModule,
    DataloaderModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
