import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { UsersAppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(UsersAppModule);
  const port = Number(process.env.PORT ?? 4001);
  await app.listen(port);
  Logger.log(`users subgraph ready at http://localhost:${port}/graphql`, 'Bootstrap');
}

void bootstrap();
