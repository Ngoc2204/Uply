import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';

/** HTTP setup shared by the server and the e2e tests. */
export function configureApp(app: NestExpressApplication) {
  // Behind Caddy every request comes from the proxy. Trust X-Forwarded-For from
  // private hops only, so rate limits and sessions see the real client IP.
  app.set('trust proxy', 'loopback, linklocal, uniquelocal');
  app.setGlobalPrefix('api/v1');
  app.enableCors({
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
