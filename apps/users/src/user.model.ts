import { Directive, Field, ID, ObjectType } from '@nestjs/graphql';

/**
 * The users subgraph owns `User`. The `@key` directive makes it a federated
 * entity: other subgraphs can reference a user by `id` alone and the gateway
 * comes back here (via `_entities`) to resolve the remaining fields.
 */
@ObjectType()
@Directive('@key(fields: "id")')
export class User {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field()
  email: string;
}
