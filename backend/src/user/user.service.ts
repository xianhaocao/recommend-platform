import { Injectable } from '@nestjs/common';
import { User } from './user.entity';

@Injectable()
export class UserService {
  private users: User[] = [
    { id: 1, username: 'user1', email: 'user1@example.com', password: 'password1', posts: [], following: [], followers: [], friends: [] },
    { id: 2, username: 'user2', email: 'user2@example.com', password: 'password2', posts: [], following: [], followers: [], friends: [] },
    { id: 3, username: 'user3', email: 'user3@example.com', password: 'password3', posts: [], following: [], followers: [], friends: [] },
    { id: 4, username: 'user4', email: 'user4@example.com', password: 'password4', posts: [], following: [], followers: [], friends: [] },
    { id: 5, username: 'user5', email: 'user5@example.com', password: 'password5', posts: [], following: [], followers: [], friends: [] },
  ];

  async findAll(): Promise<User[]> {
    return this.users;
  }

  async findById(id: number): Promise<User | undefined> {
    return this.users.find(user => user.id === id);
  }

  async create(username: string, email: string, password: string): Promise<User> {
    const newUser: User = {
      id: Math.max(...this.users.map(u => u.id)) + 1,
      username,
      email,
      password,
      posts: [],
      following: [],
      followers: [],
      friends: [],
    };
    this.users.push(newUser);
    return newUser;
  }
}