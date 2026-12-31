import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApp } from './support';

describe('Rate limiting behind the proxy (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    ({ app } = await createApp({ throttle: true }));
  });
  afterAll(() => app.close());

  it('limits each client IP separately', async () => {
    const login = (ip: string) =>
      request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .set('X-Forwarded-For', ip)
        .send({ email: 'nobody@uply.test', password: 'password123' });

    for (let attempt = 0; attempt < 5; attempt += 1)
      await login('203.0.113.1').expect(401);
    await login('203.0.113.1').expect(429);
    await login('203.0.113.2').expect(401);
  });
});
