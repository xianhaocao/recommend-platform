import { Injectable } from '@nestjs/common';
import { BehaviorService } from '../behavior/behavior.service';
import { PostService } from '../post/post.service';
import { SocialGraphService } from '../social-graph/social-graph.service';
import { TagService } from '../tag/tag.service';
import { UserService } from '../user/user.service';

@Injectable()
export class RecommendationService {
  constructor(
    private readonly behaviorService: BehaviorService,
    private readonly postService: PostService,
    private readonly socialGraphService: SocialGraphService,
    private readonly tagService: TagService,
    private readonly userService: UserService,
  ) {}

  // 主推荐入口 - 根据用户行为数据量自动选择推荐策略
  async getRecommendations(userId: number, topN: number = 10) {
    const userBehaviors = await this.behaviorService.getUserBehaviors(userId);
    
    if (userBehaviors.length === 0) {
      // 完全新用户 - 冷启动推荐
      return this.coldStartRecommendation(userId, topN);
    } else if (userBehaviors.length < 10) {
      // 少量行为数据 - 快速学习推荐
      return this.fastLearningRecommendation(userId, topN);
    } else {
      // 足够行为数据 - 混合推荐
      return this.hybridRecommendation(userId, topN);
    }
  }

  // 基于ItemCF的协同过滤算法
  async itemCF(userId: number, topN: number = 10) {
    const allBehaviors = await this.behaviorService.getAllBehaviors();
    const allPosts = await this.postService.findAll();

    // 构建用户-物品评分矩阵
    const userItemMatrix: Map<number, Map<number, number>> = new Map();

    for (const behavior of allBehaviors) {
      if (!userItemMatrix.has(behavior.userId)) {
        userItemMatrix.set(behavior.userId, new Map());
      }
      userItemMatrix.get(behavior.userId)!.set(behavior.postId, behavior.score);
    }

    // 构建物品-物品相似度矩阵
    const itemSimilarityMatrix: Map<number, Map<number, number>> = new Map();

    // 计算物品之间的余弦相似度
    const items = allPosts.map((post) => post.id);

    for (let i = 0; i < items.length; i++) {
      const itemA = items[i];
      if (!itemSimilarityMatrix.has(itemA)) {
        itemSimilarityMatrix.set(itemA, new Map());
      }

      for (let j = i + 1; j < items.length; j++) {
        const itemB = items[j];
        const similarity = this.calculateCosineSimilarity(itemA, itemB, userItemMatrix);

        itemSimilarityMatrix.get(itemA)!.set(itemB, similarity);
        if (!itemSimilarityMatrix.has(itemB)) {
          itemSimilarityMatrix.set(itemB, new Map());
        }
        itemSimilarityMatrix.get(itemB)!.set(itemA, similarity);
      }
    }

    // 为用户生成推荐
    const userScores = userItemMatrix.get(userId) || new Map();
    const recommendationScores: Map<number, number> = new Map();

    // 遍历用户已评分的物品
    for (const [itemId, score] of userScores.entries()) {
      // 获取与该物品相似的其他物品
      const similarItems = itemSimilarityMatrix.get(itemId) || new Map();

      // 计算推荐分数
      for (const [similarItemId, similarity] of similarItems.entries()) {
        // 跳过用户已经评分过的物品
        if (userScores.has(similarItemId)) continue;

        const currentScore = recommendationScores.get(similarItemId) || 0;
        recommendationScores.set(similarItemId, currentScore + similarity * score);
      }
    }

    // 排序并返回topN推荐
    return Array.from(recommendationScores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, topN)
      .map(([postId]) => postId);
  }

  // 计算余弦相似度
  private calculateCosineSimilarity(
    itemA: number,
    itemB: number,
    userItemMatrix: Map<number, Map<number, number>>,
  ): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    // 找到所有同时评分过itemA和itemB的用户
    const usersRatedA = new Set<number>();
    const usersRatedB = new Set<number>();

    for (const [userId, itemScores] of userItemMatrix.entries()) {
      if (itemScores.has(itemA)) usersRatedA.add(userId);
      if (itemScores.has(itemB)) usersRatedB.add(userId);
    }

    const commonUsers = new Set([...usersRatedA].filter((user) => usersRatedB.has(user)));

    for (const userId of commonUsers) {
      const scoreA = userItemMatrix.get(userId)!.get(itemA)!;
      const scoreB = userItemMatrix.get(userId)!.get(itemB)!;

      dotProduct += scoreA * scoreB;
      normA += scoreA * scoreA;
      normB += scoreB * scoreB;
    }

    if (normA === 0 || normB === 0) return 0;

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  // 基于内容的推荐 - 使用简单的文本相似度
  async contentBased(userId: number, topN: number = 10) {
    const allPosts = await this.postService.findAll();
    const userBehaviors = await this.behaviorService.getUserBehaviors(userId);

    // 获取用户喜欢的帖子
    const likedPostIds = new Set(
      userBehaviors
        .filter((b) => b.behaviorType === 'like' || b.behaviorType === 'comment')
        .map((b) => b.postId),
    );

    const likedPosts = allPosts.filter((post) => likedPostIds.has(post.id));
    if (likedPosts.length === 0) return [];

    // 计算所有帖子与用户喜欢帖子的平均相似度
    const postSimilarities: Map<number, number> = new Map();

    for (const post of allPosts) {
      if (likedPostIds.has(post.id)) continue;

      let totalSimilarity = 0;
      for (const likedPost of likedPosts) {
        const similarity = this.calculateTextSimilarity(
          post.title + ' ' + post.content,
          likedPost.title + ' ' + likedPost.content,
        );
        totalSimilarity += similarity;
      }

      const avgSimilarity = totalSimilarity / likedPosts.length;
      postSimilarities.set(post.id, avgSimilarity);
    }

    // 排序并返回topN推荐
    return Array.from(postSimilarities.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, topN)
      .map(([postId]) => postId);
  }

  // 简单的文本相似度计算（词袋模型 + 余弦相似度）
  private calculateTextSimilarity(text1: string, text2: string): number {
    // 分词并转换为小写
    const words1 = text1.toLowerCase().split(/\W+/).filter(Boolean);
    const words2 = text2.toLowerCase().split(/\W+/).filter(Boolean);

    // 构建词汇表
    const vocabulary = new Set([...words1, ...words2]);

    // 构建词频向量
    const vector1 = Array.from(vocabulary).map((word) =>
      words1.filter((w) => w === word).length,
    );
    const vector2 = Array.from(vocabulary).map((word) =>
      words2.filter((w) => w === word).length,
    );

    // 计算余弦相似度
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < vector1.length; i++) {
      dotProduct += vector1[i] * vector2[i];
      norm1 += vector1[i] * vector1[i];
      norm2 += vector2[i] * vector2[i];
    }

    if (norm1 === 0 || norm2 === 0) return 0;

    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  }

  // 混合推荐 - 融合ItemCF和内容基于推荐
  async hybridRecommendation(userId: number, topN: number = 10) {
    const [itemCFRecs, contentRecs] = await Promise.all([
      this.itemCF(userId, topN * 2),
      this.contentBased(userId, topN * 2),
    ]);

    // 融合策略：加权平均
    const recommendationScores: Map<number, number> = new Map();

    // ItemCF结果权重0.6
    for (let i = 0; i < itemCFRecs.length; i++) {
      const postId = itemCFRecs[i];
      const score = 1 - i / itemCFRecs.length; // 排名越高分数越高
      recommendationScores.set(postId, (recommendationScores.get(postId) || 0) + score * 0.6);
    }

    // 内容基于结果权重0.4
    for (let i = 0; i < contentRecs.length; i++) {
      const postId = contentRecs[i];
      const score = 1 - i / contentRecs.length;
      recommendationScores.set(postId, (recommendationScores.get(postId) || 0) + score * 0.4);
    }

    // 排序并返回topN
    return Array.from(recommendationScores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, topN)
      .map(([postId]) => postId);
  }

  // 优化推荐多样性 - 使用基于相似度的多样性优化
  async diverseRecommendation(userId: number, topN: number = 10, diversity: number = 0.5) {
    const hybridRecs = await this.hybridRecommendation(userId, topN * 5);
    const allPosts = await this.postService.findAll();

    if (hybridRecs.length === 0) return [];

    // 构建推荐列表
    const recommended: number[] = [hybridRecs[0]];

    for (let i = 1; i < hybridRecs.length && recommended.length < topN; i++) {
      const candidate = hybridRecs[i];
      const candidatePost = allPosts.find((p) => p.id === candidate);
      if (!candidatePost) continue;

      // 计算候选与已推荐列表的平均相似度
      let avgSimilarity = 0;
      for (const recId of recommended) {
        const recPost = allPosts.find((p) => p.id === recId);
        if (recPost) {
          const sim = this.calculateTextSimilarity(
            candidatePost.title + ' ' + candidatePost.content,
            recPost.title + ' ' + recPost.content,
          );
          avgSimilarity += sim;
        }
      }
      avgSimilarity /= recommended.length;

      // 如果相似度足够低，加入推荐列表
      if (avgSimilarity < diversity) {
        recommended.push(candidate);
      }
    }

    // 如果多样性过滤后数量不足，补充剩余的
    if (recommended.length < topN) {
      for (const postId of hybridRecs) {
        if (!recommended.includes(postId)) {
          recommended.push(postId);
          if (recommended.length >= topN) break;
        }
      }
    }

    return recommended;
  }

  // 基于社交图的推荐 - 利用用户社交关系提高召回效率
  async socialGraphBasedRecommendation(userId: number, topN: number = 10) {
    // 获取用户的社交关系（关注、粉丝、好友）
    const [following, followers, friends] = await Promise.all([
      this.socialGraphService.getFollowing(userId),
      this.socialGraphService.getFollowers(userId),
      this.socialGraphService.getFriends(userId)
    ]);

    // 合并所有相关用户
    const relatedUsers = new Set([...following, ...followers, ...friends]);
    if (relatedUsers.size === 0) {
      // 如果没有社交关系，返回混合推荐结果
      return this.hybridRecommendation(userId, topN);
    }

    // 获取所有相关用户的行为数据
    const allBehaviors = await this.behaviorService.getAllBehaviors();
    const relatedUserBehaviors = allBehaviors.filter(behavior => 
      relatedUsers.has(behavior.userId)
    );

    // 计算相关用户喜欢的帖子
    const postScores = new Map<number, number>();
    for (const behavior of relatedUserBehaviors) {
      if (behavior.behaviorType === 'like' || behavior.behaviorType === 'comment' || behavior.behaviorType === 'share') {
        const currentScore = postScores.get(behavior.postId) || 0;
        postScores.set(behavior.postId, currentScore + behavior.score);
      }
    }

    // 获取用户自己的行为数据，过滤掉已经看过的帖子
    const userBehaviors = await this.behaviorService.getUserBehaviors(userId);
    const userPostIds = new Set(userBehaviors.map(behavior => behavior.postId));

    // 过滤掉用户已经看过的帖子并排序
    const recommendedPostIds = Array.from(postScores.entries())
      .filter(([postId]) => !userPostIds.has(postId))
      .sort((a, b) => b[1] - a[1])
      .slice(0, topN)
      .map(([postId]) => postId);

    // 如果社交推荐结果不足，用混合推荐补充
    if (recommendedPostIds.length < topN) {
      const hybridRecs = await this.hybridRecommendation(userId, topN * 2);
      const remaining = topN - recommendedPostIds.length;
      
      for (const postId of hybridRecs) {
        if (!recommendedPostIds.includes(postId) && !userPostIds.has(postId)) {
          recommendedPostIds.push(postId);
          if (recommendedPostIds.length >= topN) break;
        }
      }
    }

    return recommendedPostIds;
  }

  // 冷启动推荐 - 针对新用户的推荐策略
  async coldStartRecommendation(userId: number, topN: number = 10) {
    // 1. 检查用户是否为新用户（行为数据少于3条）
    const userBehaviors = await this.behaviorService.getUserBehaviors(userId);
    const isNewUser = userBehaviors.length < 3;
    
    if (!isNewUser) {
      // 如果不是新用户，使用混合推荐
      return this.hybridRecommendation(userId, topN);
    }
    
    // 2. 获取用户信息和人口统计特征
    const user = await this.userService.findById(userId);
    
    // 3. 结合多种冷启动策略
    const [hotPosts, demographicPosts, defaultPosts] = await Promise.all([
      this.getHotPosts(topN),
      this.getDemographicRecommendation(userId, topN),
      this.getDefaultRecommendation(topN)
    ]);
    
    // 4. 融合冷启动推荐结果
    const fusedRecommendations = this.fuseColdStartRecommendations(
      hotPosts,
      demographicPosts,
      defaultPosts,
      topN
    );
    
    return fusedRecommendations;
  }
  
  // 获取热门内容
  async getHotPosts(topN: number = 10) {
    const allPosts = await this.postService.findAll();
    
    // 基于点赞数和评论数计算热度
    return allPosts
      .sort((a, b) => b.likes - a.likes)
      .slice(0, topN)
      .map(post => post.id);
  }
  
  // 基于人口统计学特征的推荐
  async getDemographicRecommendation(userId: number, topN: number = 10) {
    const user = await this.userService.findById(userId);
    if (!user || !user.age || !user.location) {
      return [];
    }
    
    // 获取所有用户
    const allUsers = await this.userService.findAll();
    
    // 找到与当前用户人口统计学特征相似的用户
    const similarUsers = allUsers.filter(u => 
      u.id !== userId &&
      u.age !== undefined && user.age !== undefined && Math.abs(u.age - user.age) <= 5 &&
      u.location && u.location === user.location
    );
    
    if (similarUsers.length === 0) {
      return [];
    }
    
    // 获取相似用户的行为数据
    const allBehaviors = await this.behaviorService.getAllBehaviors();
    const similarUserBehaviors = allBehaviors.filter(behavior => 
      similarUsers.some(u => u.id === behavior.userId)
    );
    
    // 计算相似用户喜欢的帖子
    const postScores = new Map<number, number>();
    for (const behavior of similarUserBehaviors) {
      if (behavior.behaviorType === 'like' || behavior.behaviorType === 'comment') {
        const currentScore = postScores.get(behavior.postId) || 0;
        postScores.set(behavior.postId, currentScore + behavior.score);
      }
    }
    
    // 排序并返回topN
    return Array.from(postScores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, topN)
      .map(([postId]) => postId);
  }
  
  // 默认推荐 - 基于标签和分类的多样性推荐
  async getDefaultRecommendation(topN: number = 10) {
    const allPosts = await this.postService.findAll();
    
    // 随机选择不同标签的帖子，保证多样性
    const tagToPosts = new Map<string, number[]>();
    
    for (const post of allPosts) {
      for (const tag of post.tags) {
        if (!tagToPosts.has(tag.name)) {
          tagToPosts.set(tag.name, []);
        }
        tagToPosts.get(tag.name)?.push(post.id);
      }
    }
    
    // 随机选择标签并从中选择帖子
    const tags = Array.from(tagToPosts.keys());
    const recommended: number[] = [];
    
    while (recommended.length < topN && tags.length > 0) {
      const randomTagIndex = Math.floor(Math.random() * tags.length);
      const tag = tags[randomTagIndex];
      const posts = tagToPosts.get(tag) || [];
      
      if (posts.length > 0) {
        const randomPostIndex = Math.floor(Math.random() * posts.length);
        const postId = posts[randomPostIndex];
        
        if (!recommended.includes(postId)) {
          recommended.push(postId);
        }
      }
      
      // 移除已选标签
      tags.splice(randomTagIndex, 1);
    }
    
    // 如果数量不足，补充热门帖子
    if (recommended.length < topN) {
      const hotPosts = await this.getHotPosts(topN);
      for (const postId of hotPosts) {
        if (!recommended.includes(postId)) {
          recommended.push(postId);
          if (recommended.length >= topN) break;
        }
      }
    }
    
    return recommended;
  }
  
  // 融合冷启动推荐结果
  private fuseColdStartRecommendations(
    hotPosts: number[],
    demographicPosts: number[],
    defaultPosts: number[],
    topN: number
  ): number[] {
    const recommendationScores = new Map<number, number>();
    
    // 热门内容权重0.4
    for (let i = 0; i < hotPosts.length; i++) {
      const postId = hotPosts[i];
      const score = 1 - i / hotPosts.length;
      recommendationScores.set(postId, (recommendationScores.get(postId) || 0) + score * 0.4);
    }
    
    // 人口统计学推荐权重0.3
    for (let i = 0; i < demographicPosts.length; i++) {
      const postId = demographicPosts[i];
      const score = 1 - i / demographicPosts.length;
      recommendationScores.set(postId, (recommendationScores.get(postId) || 0) + score * 0.3);
    }
    
    // 默认推荐权重0.3
    for (let i = 0; i < defaultPosts.length; i++) {
      const postId = defaultPosts[i];
      const score = 1 - i / defaultPosts.length;
      recommendationScores.set(postId, (recommendationScores.get(postId) || 0) + score * 0.3);
    }
    
    // 排序并返回topN
    return Array.from(recommendationScores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, topN)
      .map(([postId]) => postId);
  }
  
  // 快速学习算法 - 根据少量交互快速建模
  async fastLearningRecommendation(userId: number, topN: number = 10) {
    const userBehaviors = await this.behaviorService.getUserBehaviors(userId);
    
    // 如果用户行为数据足够多，使用混合推荐
    if (userBehaviors.length >= 10) {
      return this.hybridRecommendation(userId, topN);
    }
    
    // 获取用户喜欢的帖子
    const likedPostIds = new Set(
      userBehaviors
        .filter((b) => b.behaviorType === 'like' || b.behaviorType === 'comment')
        .map((b) => b.postId)
    );
    
    const allPosts = await this.postService.findAll();
    const likedPosts = allPosts.filter((post) => likedPostIds.has(post.id));
    
    if (likedPosts.length === 0) {
      // 如果没有喜欢的帖子，使用冷启动推荐
      return this.coldStartRecommendation(userId, topN);
    }
    
    // 快速学习用户兴趣：基于喜欢的帖子的标签
    const interestTags = new Map<string, number>();
    
    for (const post of likedPosts) {
      for (const tag of post.tags) {
        const count = interestTags.get(tag.name) || 0;
        interestTags.set(tag.name, count + 1);
      }
    }
    
    // 获取所有帖子并计算与用户兴趣的匹配度
    const postScores = new Map<number, number>();
    
    for (const post of allPosts) {
      if (likedPostIds.has(post.id)) continue;
      
      let score = 0;
      for (const tag of post.tags) {
        if (interestTags.has(tag.name)) {
          score += interestTags.get(tag.name) || 0;
        }
      }
      
      if (score > 0) {
        postScores.set(post.id, score);
      }
    }
    
    // 排序并返回topN
    const recommended = Array.from(postScores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, topN)
      .map(([postId]) => postId);
    
    // 如果结果不足，用冷启动推荐补充
    if (recommended.length < topN) {
      const coldStartRecs = await this.coldStartRecommendation(userId, topN);
      const remaining = topN - recommended.length;
      
      for (const postId of coldStartRecs) {
        if (!recommended.includes(postId)) {
          recommended.push(postId);
          if (recommended.length >= topN) break;
        }
      }
    }
    
    return recommended;
  }
  
  // 冷启动效果评估
  async evaluateColdStartEffectiveness() {
    // 获取所有新用户（行为数据少于3条）
    const allUsers = await this.userService.findAll();
    const newUsers = [];
    
    for (const user of allUsers) {
      const behaviors = await this.behaviorService.getUserBehaviors(user.id);
      if (behaviors.length < 3) {
        newUsers.push(user);
      }
    }
    
    // 评估指标：点击率、转化率、停留时间等
    // 这里简单实现一个基于行为的评估
    const evaluationResults = {
      totalNewUsers: newUsers.length,
      avgRecommendationCount: 0,
      avgInteractionRate: 0
    };
    
    if (newUsers.length === 0) {
      return evaluationResults;
    }
    
    let totalInteractions = 0;
    let totalRecommendations = 0;
    
    for (const user of newUsers) {
      const recommendations = await this.coldStartRecommendation(user.id, 10);
      const userBehaviors = await this.behaviorService.getUserBehaviors(user.id);
      
      totalRecommendations += recommendations.length;
      
      // 计算用户对推荐内容的交互数
      const interactedPosts = new Set(userBehaviors.map(b => b.postId));
      const interactionCount = recommendations.filter(postId => interactedPosts.has(postId)).length;
      totalInteractions += interactionCount;
    }
    
    evaluationResults.avgRecommendationCount = totalRecommendations / newUsers.length;
    evaluationResults.avgInteractionRate = totalInteractions / totalRecommendations;
    
    return evaluationResults;
  }
}