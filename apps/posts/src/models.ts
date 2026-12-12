import { Directive, Field, ID, ObjectType } from '@nestjs/graphql';

/**
 * This subgraph's view of `User`. It only knows the key (`id`); name and email
 * live in the users subgraph. It also contributes a new field, `posts`, which
 * is declared on the resolver (see `UserPostsResolver`).
 */
@ObjectType()
@Directive('@key(fields: "id")')
export class User {
  @Field(() => ID)
  id: string;
}

@ObjectType()
export class Post {
  @Field(() => ID)
  id: string;

  @Field()
  title: string;

  @Field()
  body: string;

  @Field(() => User)
  author: User;
}

/** Storage shape: the post keeps only the author's id, not the user itself. */
export interface PostRecord {
  id: string;
  title: string;
  body: string;
  authorId: string;
}
