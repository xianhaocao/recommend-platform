import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tag } from './tag.entity';
import * as tfidf from 'tfidf';
import { KMeans } from 'kmeans-js';

@Injectable()
export class TagService {
  constructor(
    @InjectRepository(Tag) private tagRepository: Repository<Tag>,
  ) {}

  // 创建或更新标签
  async createOrUpdateTag(name: string): Promise<Tag> {
    let tag = await this.tagRepository.findOne({ where: { name } });
    if (tag) {
      tag.count++;
      await this.tagRepository.save(tag);
    } else {
      const vector = this.vectorizeTag(name);
      tag = this.tagRepository.create({ name, vector, clusterId: 0 });
      await this.tagRepository.save(tag);
      // 自动触发聚类更新
      await this.updateClusters();
    }
    return tag;
  }

  // 标签向量化 - 使用简单的词袋模型 + TF-IDF
  private vectorizeTag(name: string): number[] {
    // 这里使用简单的实现，实际项目中可以替换为Word2Vec或BERT
    const words = name.toLowerCase().split(/\W+/).filter(Boolean);
    const tfidfInstance = new tfidf();
    tfidfInstance.addDocument(words);
    const vocabulary = tfidfInstance.listTerms(0).map(term => term.term);
    const vector = vocabulary.map(term => tfidfInstance.tfidf(term, 0));
    return vector;
  }

  // 执行K-means聚类
  async updateClusters(k: number = 5): Promise<void> {
    const allTags = await this.tagRepository.find();
    if (allTags.length < k) return;

    const vectors = allTags.map(tag => tag.vector);
    const kmeans = new KMeans(k);
    const result = kmeans.cluster(vectors);

    // 更新每个标签的聚类ID
    for (let i = 0; i < allTags.length; i++) {
      allTags[i].clusterId = result.clusters[i].cluster;
      await this.tagRepository.save(allTags[i]);
    }
  }

  // 获取所有标签
  async getAllTags(): Promise<Tag[]> {
    return this.tagRepository.find();
  }

  // 根据聚类ID获取标签
  async getTagsByCluster(clusterId: number): Promise<Tag[]> {
    return this.tagRepository.find({ where: { clusterId } });
  }

  // 为内容推荐标签
  async recommendTags(content: string, topN: number = 5): Promise<Tag[]> {
    // 简单实现：将内容分词后匹配标签
    const contentWords = content.toLowerCase().split(/\W+/).filter(Boolean);
    const allTags = await this.tagRepository.find();

    // 计算内容与每个标签的相似度
    const tagScores = allTags.map(tag => {
      const tagWords = tag.name.toLowerCase().split(/\W+/).filter(Boolean);
      const commonWords = new Set([...contentWords, ...tagWords]);
      const contentVector = Array.from(commonWords).map(word => contentWords.includes(word) ? 1 : 0);
      const tagVector = Array.from(commonWords).map(word => tagWords.includes(word) ? 1 : 0);
      const similarity = this.cosineSimilarity(contentVector, tagVector);
      return { tag, similarity };
    });

    // 排序并返回topN
    return tagScores
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topN)
      .map(item => item.tag);
  }

  // 计算余弦相似度
  private cosineSimilarity(vec1: number[], vec2: number[]): number {
    if (vec1.length !== vec2.length) return 0;
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;
    for (let i = 0; i < vec1.length; i++) {
      dotProduct += vec1[i] * vec2[i];
      norm1 += vec1[i] * vec1[i];
      norm2 += vec2[i] * vec2[i];
    }
    if (norm1 === 0 || norm2 === 0) return 0;
    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  }

  // 获取标签可视化数据
  async getTagVisualizationData(): Promise<any> {
    const allTags = await this.tagRepository.find();
    const clusters = new Map<number, Tag[]>();
    for (const tag of allTags) {
      if (!clusters.has(tag.clusterId)) {
        clusters.set(tag.clusterId, []);
      }
      clusters.get(tag.clusterId)!.push(tag);
    }

    // 构建可视化数据结构
    return {
      nodes: allTags.map(tag => ({
        id: tag.id,
        name: tag.name,
        cluster: tag.clusterId,
        size: tag.count,
      })),
      links: this.generateTagLinks(allTags),
    };
  }

  // 生成标签之间的关联
  private generateTagLinks(tags: Tag[]): any[] {
    const links: any[] = [];
    for (let i = 0; i < tags.length; i++) {
      for (let j = i + 1; j < tags.length; j++) {
        const similarity = this.cosineSimilarity(tags[i].vector, tags[j].vector);
        if (similarity > 0.5) {
          links.push({
            source: tags[i].id,
            target: tags[j].id,
            value: similarity,
          });
        }
      }
    }
    return links;
  }
}