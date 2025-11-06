import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { TagService } from './tag.service';

@Injectable()
export class TagSchedulerService {
  constructor(private readonly tagService: TagService) {}

  // 每天凌晨2点更新标签聚类
  @Cron('0 0 2 * * *')
  async handleCron() {
    await this.tagService.updateClusters();
    console.log('标签聚类已更新');
  }

  // 每小时更新一次标签聚类（用于测试）
  @Cron('0 * * * * *')
  async handleHourlyCron() {
    await this.tagService.updateClusters();
    console.log('标签聚类已更新（每小时）');
  }
}