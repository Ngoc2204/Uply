import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApp } from './support';

describe('Rate limiting (e2e)', () => {
  let app: NestExpressApplication;

  beforeEach(async () => {
    ({ app } = await createApp({ throttle: true }));
  });
  afterEach(async () => {
    delete process.env.RENDER;
    delete process.env.PROXY_SECRET;
    await app.close();
  });

  const login = (headers: Record<string, string>) =>
    request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set(headers)
      .send({ email: 'nobody@uply.test', password: 'password123' });

  async function exhaust(headers: (attempt: number) => Record<string, string>) {
    for (let attempt = 0; attempt < 5; attempt += 1)
      await login(headers(attempt)).expect(401);
    await login(headers(5)).expect(429);
  }

  it('limits each client IP separately behind a private proxy', async () => {
    await exhaust(() => ({ 'X-Forwarded-For': '203.0.113.1' }));
    await login({ 'X-Forwarded-For': '203.0.113.2' }).expect(401);
  });

  it('follows the Cloudflare client IP on Render, not X-Forwarded-For', async () => {
    process.env.RENDER = 'true';
    await exhaust((attempt) => ({
      'CF-Connecting-IP': '203.0.113.1',
      'X-Forwarded-For': `198.51.100.${attempt}`,
    }));
    await login({ 'CF-Connecting-IP': '203.0.113.2' }).expect(401);
  });

  it('separates visitors reported by the web app', async () => {
    process.env.RENDER = 'true';
    process.env.PROXY_SECRET = 'shared-secret';
    const visitor = (ip: string) => ({
      'CF-Connecting-IP': '203.0.113.1',
      'X-Uply-Proxy-Secret': 'shared-secret',
      'X-Uply-Client-IP': ip,
    });
    await exhaust(() => visitor('192.0.2.1'));
    await login(visitor('192.0.2.2')).expect(401);
  });

  it('ignores a reported visitor without the right secret', async () => {
    process.env.RENDER = 'true';
    process.env.PROXY_SECRET = 'shared-secret';
    await exhaust((attempt) => ({
      'CF-Connecting-IP': '203.0.113.1',
      'X-Uply-Proxy-Secret': 'wrong',
      'X-Uply-Client-IP': `192.0.2.${attempt}`,
    }));
  });
});
