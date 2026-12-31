import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('Tenant Isolation (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('blocks user A from accessing Workspace B (cross-tenant access)', async () => {
    // 1. Create User A and User B
    const userA = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'user_a@uply.test',
        password: 'password123',
        displayName: 'User A',
      });

    const userB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'user_b@uply.test',
        password: 'password123',
        displayName: 'User B',
      });

    // 2. Extract tokens
    const tokenA = userA.body.accessToken;
    const tokenB = userB.body.accessToken;

    // 3. Get workspaces for User B
    const workspacesResponse = await request(app.getHttpServer())
      .get('/api/v1/workspaces')
      .set('Authorization', `Bearer ${tokenB}`);

    expect(workspacesResponse.status).toBe(200);
    const workspaceB = workspacesResponse.body[0];

    // 4. Try to access Workspace B using User A's token
    const crossTenantResponse = await request(app.getHttpServer())
      .get(`/api/v1/workspaces/${workspaceB.id}`)
      .set('Authorization', `Bearer ${tokenA}`);

    // 5. Assert it's blocked (Forbidden or Unauthorized)
    expect(crossTenantResponse.status).toBe(403);
  });
});
