import { Args, ID, Mutation, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { CreatePostInput } from './create-post.input.js';
import { Post, PostRecord, User } from './models.js';
import { PostsService } from './posts.service.js';

@Resolver(() => Post)
export class PostsResolver {
  constructor(private readonly postsService: PostsService) {}

  @Query(() => [Post])
  posts(): PostRecord[] {
    return this.postsService.findAll();
  }

  @Query(() => Post, { nullable: true })
  post(@Args('id', { type: () => ID }) id: string): PostRecord | undefined {
    return this.postsService.findById(id);
  }

  @Mutation(() => Post)
  createPost(@Args('input') input: CreatePostInput): PostRecord {
    return this.postsService.create(input);
  }

  /**
   * Return a reference, not a user. The gateway sees `{ __typename: 'User', id }`
   * and fetches name/email from the users subgraph only if the query asks for them.
   */
  @ResolveField(() => User)
  author(@Parent() post: PostRecord): User {
    return { id: post.authorId };
  }
}

@Resolver(() => User)
export class UserPostsResolver {
  constructor(private readonly postsService: PostsService) {}

  /** Adds `User.posts` to the supergraph. Users itself knows nothing about posts. */
  @ResolveField(() => [Post])
  posts(@Parent() user: User): PostRecord[] {
    return this.postsService.findByAuthor(user.id);
  }
}
