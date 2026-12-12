import { Injectable } from '@nestjs/common';
import { User } from './user.model.js';

/** In-memory store. A real service would sit on a database. */
@Injectable()
export class UsersService {
  private readonly users: User[] = [
    { id: 'u1', name: 'Alice Example', email: 'alice@example.com' },
    { id: 'u2', name: 'Bob Example', email: 'bob@example.com' },
    { id: 'u3', name: 'Carol Example', email: 'carol@example.com' },
  ];

  findAll(): User[] {
    return this.users;
  }

  findById(id: string): User | undefined {
    return this.users.find((user) => user.id === id);
  }
}
