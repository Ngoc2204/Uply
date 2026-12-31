import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ThrottlerGuard } from '@nestjs/throttler';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { DatabaseService } from '../src/database.service';

export async function createApp({ throttle = false } = {}) {
  if (!throttle)
    jest.spyOn(ThrottlerGuard.prototype, 'canActivate').mockResolvedValue(true);
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  const db = await app.get(DatabaseService).getClient();
  return { app, db };
}

export type Account = {
  userId: string;
  email: string;
  token: string;
  cookie: string;
  workspaceId: string;
};

export async function register(app: NestExpressApplication): Promise<Account> {
  const email = `${randomUUID()}@uply.test`;
  const response = await request(app.getHttpServer())
    .post('/api/v1/auth/register')
    .send({ email, password: 'password123', displayName: 'Tester' })
    .expect(201);
  const body = response.body as { user: { id: string }; accessToken: string };
  const workspaces = await request(app.getHttpServer())
    .get('/api/v1/workspaces')
    .auth(body.accessToken, { type: 'bearer' })
    .expect(200);
  const [membership] = workspaces.body as Array<{ workspace: { id: string } }>;
  return {
    userId: body.user.id,
    email,
    token: body.accessToken,
    cookie: refreshCookie(response),
    workspaceId: membership.workspace.id,
  };
}

export function refreshCookie(response: request.Response) {
  const [cookie] = response.headers['set-cookie'] as unknown as string[];
  return cookie.split(';')[0];
}
