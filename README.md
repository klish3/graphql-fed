# graphql-fed

Two NestJS GraphQL services composed into one graph with Apollo Federation 2.

```
                    ┌────────────────────┐
   client ────────▶ │  gateway  :4000    │  Apollo Gateway (NestJS)
                    └─────────┬──────────┘
                ┌─────────────┴─────────────┐
                ▼                           ▼
     ┌────────────────────┐      ┌────────────────────┐
     │  users  :4001      │      │  posts  :4002      │
     │  owns User         │      │  owns Post         │
     │                    │      │  adds User.posts   │
     └────────────────────┘      └────────────────────┘
```

- **users** owns the `User` entity (`id`, `name`, `email`).
- **posts** owns `Post`. It stores only an `authorId`, returns `Post.author` as a
  reference, and adds a `posts` field to `User`. The users service knows nothing
  about posts.
- **gateway** composes both schemas into a supergraph and plans each query
  across the two services.

Both subgraphs are code-first: the schema is generated from decorated
TypeScript classes. Data is in memory.

## Run it

Needs Node 22 (`.nvmrc`).

```sh
npm install
npm run dev        # builds, starts users + posts, then the gateway
```

Open <http://localhost:4000/graphql> for Apollo Sandbox, or use curl:

```sh
curl -s localhost:4000/graphql -H 'content-type: application/json' \
  -d '{"query":"{ users { name posts { title } } }"}'
```

`npm test` builds the services and runs end-to-end tests through the gateway.
`npm run typecheck` runs `tsc` over everything.

## Queries to try

One query, two services. `name` comes from users, `posts` from posts:

```graphql
{
  users {
    name
    posts { title }
  }
}
```

The other direction, from a post to its author's fields:

```graphql
{
  post(id: "p3") {
    title
    author { name email }
  }
}
```

A mutation, routed to the posts service:

```graphql
mutation {
  createPost(input: { authorId: "u3", title: "First post", body: "Hi." }) {
    id
    author { name }
  }
}
```

## See the query plan

Outside production the gateway returns its plan when asked with a header:

```sh
curl -s localhost:4000/graphql -H 'content-type: application/json' \
  -H 'Apollo-Query-Plan-Experimental: 1' \
  -d '{"query":"{ posts { title author { name } } }"}'
```

```
QueryPlan {
  Sequence {
    Fetch(service: "posts") {
      { posts { title author { __typename id } } }
    },
    Flatten(path: "posts.@.author") {
      Fetch(service: "users") {
        { ... on User { __typename id } } =>
        { ... on User { name } }
      },
    },
  },
}
```

The gateway fetches posts first, then sends every author reference to
users in one `_entities` request. There is one call per service, not one
per post.

## How it fits together

| Piece | Where |
| --- | --- |
| `User` entity with `@key(fields: "id")` | `apps/users/src/user.model.ts` |
| `@ResolveReference` (gateway hands users an `id`, gets a `User` back) | `apps/users/src/users.resolver.ts` |
| posts' view of `User` (key only) | `apps/posts/src/models.ts` |
| `Post.author` returns `{ id }`; `User.posts` resolver | `apps/posts/src/posts.resolver.ts` |
| Input validation (`class-validator`) | `apps/posts/src/create-post.input.ts` |
| Composition with `IntrospectAndCompose` | `apps/gateway/src/app.module.ts` |
| End-to-end tests through the gateway | `test/federation.e2e.spec.ts` |

## Notes

- **NestJS 12 is ESM-only**, so the repo is native ESM (`"type": "module"`,
  `nodenext`). Tests use Vitest with SWC, because Vitest's default esbuild
  transform drops the decorator metadata Nest's dependency injection reads.
- **The tests start each subgraph as its own process.** Nest's code-first type
  registry is global to a process, so loading both subgraphs in one process
  fails with two types named `User`. Separate processes is also how they run
  for real.
- **Composition happens at gateway startup** (`IntrospectAndCompose`). That keeps
  the demo to three processes. In production you would compose ahead of time
  (`rover supergraph compose`, or a schema registry) so a breaking subgraph
  change fails in CI instead of at gateway boot.

## Not done yet

- **Batching inside a subgraph.** The gateway batches references into one
  `_entities` call, but `resolveReference` still runs once per reference. With a
  database behind it, that should go through a DataLoader.
- **Auth.** The gateway would forward the caller's identity to subgraphs (a
  custom `RemoteGraphQLDataSource`), and each subgraph would enforce it.
- **Referential integrity.** `createPost` accepts any `authorId`; posts can't see
  whether the user exists without asking the users service.
- **Persistence.** Everything is in memory and resets on restart.
