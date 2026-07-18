import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'error', 'warn'],
  });
  app.enableShutdownHooks();

  const keepAlive = setInterval(() => undefined, 60_000);

  await new Promise<void>((resolve) => {
    const shutdown = async () => {
      clearInterval(keepAlive);
      await app.close();
      resolve();
    };

    process.once('SIGTERM', () => void shutdown());
    process.once('SIGINT', () => void shutdown());
  });
}
void bootstrap();
