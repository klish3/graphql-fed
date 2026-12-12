import { Injectable } from '@nestjs/common';
import { CreatePostInput } from './create-post.input.js';
import { PostRecord } from './models.js';

/** In-memory store. A real service would sit on a database. */
@Injectable()
export class PostsService {
  private readonly posts: PostRecord[] = [
    { id: 'p1', title: 'Hello, federation', body: 'Two subgraphs, one graph.', authorId: 'u1' },
    { id: 'p2', title: 'Entities and keys', body: '@key lets subgraphs share a type.', authorId: 'u1' },
    { id: 'p3', title: 'Gateway notes', body: 'The gateway plans the query.', authorId: 'u2' },
  ];
  private nextId = this.posts.length + 1;

  findAll(): PostRecord[] {
    return this.posts;
  }

  findById(id: string): PostRecord | undefined {
    return this.posts.find((post) => post.id === id);
  }

  findByAuthor(authorId: string): PostRecord[] {
    return this.posts.filter((post) => post.authorId === authorId);
  }

  create(input: CreatePostInput): PostRecord {
    const post: PostRecord = { id: `p${this.nextId++}`, ...input };
    this.posts.push(post);
    return post;
  }
}
