import { Injectable } from '@nestjs/common';
import { User } from './user.entity';

@Injectable()
export class UserService {
  private users: User[] = [
    { id: 1, username: 'user1', email: 'user1@example.com', password: 'password1', posts: [] },
    { id: 2, username: 'user2', email: 'user2@example.com', password: 'password2', posts: [] },
  ];

  async findAll(): Promise<User[]> {
    return this.users;
  }

  async create(username: string, email: string, password: string): Promise<User> {
    const newUser: User = {
      id: Math.max(...this.users.map(u => u.id)) + 1,
      username,
      email,
      password,
      posts: [],
    };
    this.users.push(newUser);
    return newUser;
  }
}