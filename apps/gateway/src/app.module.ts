import { IntrospectAndCompose } from '@apollo/gateway';
import { ApolloGatewayDriver, ApolloGatewayDriverConfig } from '@nestjs/apollo';
import { DynamicModule, Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';

export interface SubgraphConfig {
  name: string;
  url: string;
}

export function subgraphsFromEnv(env: NodeJS.ProcessEnv = process.env): SubgraphConfig[] {
  return [
    { name: 'users', url: env.USERS_URL ?? 'http://localhost:4001/graphql' },
    { name: 'posts', url: env.POSTS_URL ?? 'http://localhost:4002/graphql' },
  ];
}

@Module({})
export class GatewayAppModule {
  static forRoot(subgraphs: SubgraphConfig[]): DynamicModule {
    return {
      module: GatewayAppModule,
      imports: [
        GraphQLModule.forRoot<ApolloGatewayDriverConfig>({
          driver: ApolloGatewayDriver,
          gateway: {
            // Fetches each subgraph's SDL at startup and composes the supergraph
            // in-process. Fine for a demo. In production you would compose ahead of
            // time (`rover supergraph compose`) or use a schema registry, so a bad
            // subgraph deploy fails in CI, not when the gateway starts.
            supergraphSdl: new IntrospectAndCompose({ subgraphs }),
          },
        }),
      ],
    };
  }
}
