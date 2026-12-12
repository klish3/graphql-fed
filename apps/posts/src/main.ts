import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { PostsAppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(PostsAppModule);
  const port = Number(process.env.PORT ?? 4002);
  await app.listen(port);
  Logger.log(`posts subgraph ready at http://localhost:${port}/graphql`, 'Bootstrap');
}

void bootstrap();
