import 'reflect-metadata';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AddressInfo } from 'node:net';
import { GatewayAppModule } from '../apps/gateway/src/app.module.js';
import { RunningSubgraph, startSubgraph } from './support/processes.js';

// Subgraphs run as separate processes (as in production). The gateway runs
// in-process through Nest's testing module.
describe('federated graph (through the gateway)', () => {
  const subgraphs: RunningSubgraph[] = [];
  let gateway: INestApplication | undefined;
  let gatewayUrl: string;

  async function gql(query: string, variables?: Record<string, unknown>) {
    const res = await fetch(gatewayUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query, variables }),
    });
    return res.json() as Promise<{ data?: any; errors?: { message: string }[] }>;
  }

  beforeAll(async () => {
    const [users, posts] = await Promise.all([startSubgraph('users'), startSubgraph('posts')]);
    subgraphs.push(users, posts);

    const moduleRef = await Test.createTestingModule({
      imports: [
        GatewayAppModule.forRoot([
          { name: 'users', url: users.url },
          { name: 'posts', url: posts.url },
        ]),
      ],
    }).compile();
    gateway = moduleRef.createNestApplication({ logger: false });
    await gateway.listen(0, '127.0.0.1');
    const { port } = gateway.getHttpServer().address() as AddressInfo;
    gatewayUrl = `http://127.0.0.1:${port}/graphql`;
  });

  afterAll(async () => {
    await gateway?.close();
    await Promise.all(subgraphs.map((s) => s.stop()));
  });

  it('resolves User.posts, a field contributed by the posts subgraph', async () => {
    const { data, errors } = await gql(`{ users { id name posts { title } } }`);

    expect(errors).toBeUndefined();
    expect(data.users).toEqual([
      {
        id: 'u1',
        name: 'Alice Example',
        posts: [{ title: 'Hello, federation' }, { title: 'Entities and keys' }],
      },
      { id: 'u2', name: 'Bob Example', posts: [{ title: 'Gateway notes' }] },
      { id: 'u3', name: 'Carol Example', posts: [] },
    ]);
  });

  it('resolves Post.author fields from the users subgraph via the entity key', async () => {
    const { data, errors } = await gql(`{ post(id: "p3") { title author { id name email } } }`);

    expect(errors).toBeUndefined();
    expect(data.post).toEqual({
      title: 'Gateway notes',
      author: { id: 'u2', name: 'Bob Example', email: 'bob@example.com' },
    });
  });

  it('follows references in both directions in one query', async () => {
    const { data, errors } = await gql(`{ user(id: "u2") { posts { author { name } } } }`);

    expect(errors).toBeUndefined();
    expect(data.user.posts).toEqual([{ author: { name: 'Bob Example' } }]);
  });

  it('routes a mutation to the posts subgraph and the result shows up on the user', async () => {
    const created = await gql(
      `mutation ($input: CreatePostInput!) {
        createPost(input: $input) { id title author { name } }
      }`,
      { input: { authorId: 'u3', title: 'First post', body: 'Hi.' } },
    );

    expect(created.errors).toBeUndefined();
    expect(created.data.createPost).toMatchObject({
      title: 'First post',
      author: { name: 'Carol Example' },
    });

    const { data } = await gql(`{ user(id: "u3") { posts { title } } }`);
    expect(data.user.posts).toEqual([{ title: 'First post' }]);
  });

  it('rejects invalid input with a validation error', async () => {
    const { data, errors } = await gql(
      `mutation { createPost(input: { authorId: "u1", title: "", body: "x" }) { id } }`,
    );

    expect(data).toBeNull();
    expect(errors?.[0].message).toMatch(/Bad Request|title should not be empty/);
  });
});
