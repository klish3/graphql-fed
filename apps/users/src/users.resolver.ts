import { Args, ID, Query, Resolver, ResolveReference } from '@nestjs/graphql';
import { User } from './user.model.js';
import { UsersService } from './users.service.js';

@Resolver(() => User)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) {}

  @Query(() => [User])
  users(): User[] {
    return this.usersService.findAll();
  }

  @Query(() => User, { nullable: true })
  user(@Args('id', { type: () => ID }) id: string): User | undefined {
    return this.usersService.findById(id);
  }

  /**
   * Called by the gateway when another subgraph returns a `User` reference
   * (`{ __typename: 'User', id }`) and the query asks for fields owned here.
   */
  @ResolveReference()
  resolveReference(reference: { __typename: 'User'; id: string }): User | undefined {
    return this.usersService.findById(reference.id);
  }
}
