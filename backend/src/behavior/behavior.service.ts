import { Injectable } from '@nestjs/common';
import { UserBehavior } from './behavior.entity';

@Injectable()
export class BehaviorService {
  // 模拟数据库存储
  private behaviors: UserBehavior[] = [];
  private idCounter = 1;

  // 记录用户行为
  async recordBehavior(
    userId: number,
    postId: number,
    behaviorType: 'like' | 'comment' | 'view' | 'share',
  ): Promise<UserBehavior> {
    // 根据行为类型分配不同的权重分数
    const scoreMap = {
      like: 5,
      comment: 3,
      view: 1,
      share: 4,
    };

    const behavior: UserBehavior = {
      id: this.idCounter++,
      userId,
      postId,
      behaviorType,
      score: scoreMap[behaviorType],
      timestamp: new Date(),
      // 这里应该关联实际的User和Post对象，暂时用类型断言
      user: {} as any,
      post: {} as any,
    };

    this.behaviors.push(behavior);
    return behavior;
  }

  // 获取用户的所有行为
  async getUserBehaviors(userId: number): Promise<UserBehavior[]> {
    return this.behaviors.filter((b) => b.userId === userId);
  }

  // 获取所有行为数据
  async getAllBehaviors(): Promise<UserBehavior[]> {
    return this.behaviors;
  }

  // 获取用户对特定帖子的行为
  async getUserBehaviorOnPost(
    userId: number,
    postId: number,
  ): Promise<UserBehavior | undefined> {
    return this.behaviors.find(
      (b) => b.userId === userId && b.postId === postId,
    );
  }
}