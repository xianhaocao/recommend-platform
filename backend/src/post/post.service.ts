import { Injectable } from '@nestjs/common';
import { Post } from './post.entity';
import { User } from '../user/user.entity';

@Injectable()
export class PostService {
  private users: User[] = [
    { id: 1, username: 'user1', email: 'user1@example.com', password: 'password1', posts: [], following: [], followers: [], friends: [] },
    { id: 2, username: 'user2', email: 'user2@example.com', password: 'password2', posts: [], following: [], followers: [], friends: [] },
  ];

  private posts: Post[] = [
    { id: 1, title: 'Post 1', content: 'Content 1', likes: 0, author: this.users[0], tags: [] },
    { id: 2, title: 'Post 2', content: 'Content 2', likes: 0, author: this.users[1], tags: [] },
  ];

  async findAll(): Promise<Post[]> {
    return this.posts;
  }

  async create(title: string, content: string, authorId: number, tags: any[] = []): Promise<Post> {
    const author = this.users.find(u => u.id === authorId);
    if (!author) {
      throw new Error('User not found');
    }
    const newPost: Post = {
      id: Math.max(...this.posts.map(p => p.id)) + 1,
      title,
      content,
      likes: 0,
      author,
      tags,
    };
    this.posts.push(newPost);
    return newPost;
  }
}