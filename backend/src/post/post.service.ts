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
    { id: 1, title: 'Post 1', content: 'Content 1', likes: 0, author: this.users[0] },
    { id: 2, title: 'Post 2', content: 'Content 2', likes: 0, author: this.users[1] },
  ];

  async findAll(): Promise<Post[]> {
    return this.posts;
  }

  async create(title: string, content: string, authorId: number): Promise<Post> {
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
    };
    this.posts.push(newPost);
    return newPost;
  }
}