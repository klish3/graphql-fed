import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { GatewayAppModule, subgraphsFromEnv } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(GatewayAppModule.forRoot(subgraphsFromEnv()));
  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  Logger.log(`gateway ready at http://localhost:${port}/graphql`, 'Bootstrap');
}

void bootstrap();
