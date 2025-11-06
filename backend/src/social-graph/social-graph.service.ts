import { Injectable } from '@nestjs/common';
import { RedisService } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';

@Injectable()
export class SocialGraphService {
  private readonly redis: Redis;

  constructor(private readonly redisService: RedisService) {
    this.redis = this.redisService.getClient();
  }

  // 添加关注关系
  async followUser(fromUserId: number, toUserId: number): Promise<void> {
    // 存储关注关系
    await this.redis.sadd(`user:${fromUserId}:following`, toUserId);
    await this.redis.sadd(`user:${toUserId}:followers`, fromUserId);
    
    // 检查是否互相关注，如果是则建立好友关系
    const isFollowedBack = await this.redis.sismember(`user:${toUserId}:following`, fromUserId);
    if (isFollowedBack) {
      await this.redis.sadd(`user:${fromUserId}:friends`, toUserId);
      await this.redis.sadd(`user:${toUserId}:friends`, fromUserId);
    }
  }

  // 取消关注关系
  async unfollowUser(fromUserId: number, toUserId: number): Promise<void> {
    // 移除关注关系
    await this.redis.srem(`user:${fromUserId}:following`, toUserId);
    await this.redis.srem(`user:${toUserId}:followers`, fromUserId);
    
    // 移除好友关系（如果存在）
    await this.redis.srem(`user:${fromUserId}:friends`, toUserId);
    await this.redis.srem(`user:${toUserId}:friends`, fromUserId);
  }

  // 获取用户关注列表
  async getFollowing(userId: number): Promise<number[]> {
    const following = await this.redis.smembers(`user:${userId}:following`);
    return following.map(Number);
  }

  // 获取用户粉丝列表
  async getFollowers(userId: number): Promise<number[]> {
    const followers = await this.redis.smembers(`user:${userId}:followers`);
    return followers.map(Number);
  }

  // 获取用户好友列表
  async getFriends(userId: number): Promise<number[]> {
    const friends = await this.redis.smembers(`user:${userId}:friends`);
    return friends.map(Number);
  }

  // BFS 查找相关用户
  async bfs(userId: number, depth: number = 2): Promise<number[]> {
    const visited = new Set<number>();
    const queue: [number, number][] = [[userId, 0]];
    const result: number[] = [];

    visited.add(userId);

    while (queue.length > 0) {
      const [currentId, currentDepth] = queue.shift()!;

      if (currentDepth > 0) {
        result.push(currentId);
      }

      if (currentDepth >= depth) {
        continue;
      }

      // 获取当前用户的关注、粉丝和好友
      const [following, followers, friends] = await Promise.all([
        this.getFollowing(currentId),
        this.getFollowers(currentId),
        this.getFriends(currentId)
      ]);

      // 合并所有相关用户
      const relatedUsers = [...following, ...followers, ...friends];

      for (const user of relatedUsers) {
        if (!visited.has(user)) {
          visited.add(user);
          queue.push([user, currentDepth + 1]);
        }
      }
    }

    return result;
  }

  // DFS 查找相关用户
  async dfs(userId: number, depth: number = 2): Promise<number[]> {
    const visited = new Set<number>();
    const result: number[] = [];

    const dfsHelper = async (currentId: number, currentDepth: number) => {
      if (currentDepth > depth) {
        return;
      }

      if (currentDepth > 0) {
        result.push(currentId);
      }

      visited.add(currentId);

      // 获取当前用户的关注、粉丝和好友
      const [following, followers, friends] = await Promise.all([
        this.getFollowing(currentId),
        this.getFollowers(currentId),
        this.getFriends(currentId)
      ]);

      // 合并所有相关用户
      const relatedUsers = [...following, ...followers, ...friends];

      for (const user of relatedUsers) {
        if (!visited.has(user)) {
          await dfsHelper(user, currentDepth + 1);
        }
      }
    };

    await dfsHelper(userId, 0);
    return result;
  }

  // 获取用户的二度人脉
  async getSecondDegreeConnections(userId: number): Promise<number[]> {
    return this.bfs(userId, 2);
  }

  // 清理用户关系数据
  async clearUserRelations(userId: number): Promise<void> {
    await this.redis.del(`user:${userId}:following`);
    await this.redis.del(`user:${userId}:followers`);
    await this.redis.del(`user:${userId}:friends`);
  }
}