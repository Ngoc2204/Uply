import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

/** Starts the scheduler and queue consumers in the current process. */
export async function startWorker() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'error', 'warn'],
  });
  app.enableShutdownHooks();
  return app;
}
