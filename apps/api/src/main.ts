import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app);

  const config = new DocumentBuilder()
    .setTitle('Uply API')
    .setDescription('Multi-tenant website & API monitoring platform')
    .setVersion('0.1.0')
    .addBearerAuth()
    .addCookieAuth('uply_refresh')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.API_PORT ?? 4000);

  // Hosts without a background worker service run it inside the API process.
  if (process.env.RUN_WORKER === 'true') {
    const { startWorker } = await import('@uply/worker');
    await startWorker();
  }
}
void bootstrap();
