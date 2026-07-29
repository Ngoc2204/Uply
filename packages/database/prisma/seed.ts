import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/client/client.js';
import * as argon2 from 'argon2';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});
const DEMO_PASSWORD = 'password123';

async function main() {
  console.log('Start seeding...');

  const passwordHash = await argon2.hash(DEMO_PASSWORD);

  // Seed User
  const user = await prisma.user.upsert({
    where: { email: 'demo@uply.test' },
    update: { passwordHash },
    create: {
      email: 'demo@uply.test',
      passwordHash,
      displayName: 'Demo User',
    },
  });

  // Seed Workspace 1
  const workspace1 = await prisma.workspace.upsert({
    where: { slug: 'demo-workspace-1' },
    update: {},
    create: {
      name: 'Demo Workspace 1',
      slug: 'demo-workspace-1',
      members: {
        create: {
          userId: user.id,
          role: 'OWNER',
        },
      },
    },
  });

  // Seed Workspace 2
  const workspace2 = await prisma.workspace.upsert({
    where: { slug: 'demo-workspace-2' },
    update: {},
    create: {
      name: 'Demo Workspace 2',
      slug: 'demo-workspace-2',
      members: {
        create: {
          userId: user.id,
          role: 'OWNER',
        },
      },
    },
  });

  console.log(`Seeded user: ${user.email}`);
  console.log(`Seeded workspaces: ${workspace1.slug}, ${workspace2.slug}`);

  // Seed demo clients for workspace 1
  const client1 = await prisma.client.upsert({
    where: { workspaceId_slug: { workspaceId: workspace1.id, slug: 'acme-corp' } },
    update: {},
    create: {
      workspaceId: workspace1.id,
      name: 'Acme Corporation',
      slug: 'acme-corp',
      contact: 'admin@acme.test',
      notes: 'Enterprise client with high-traffic website',
    },
  });

  const client2 = await prisma.client.upsert({
    where: { workspaceId_slug: { workspaceId: workspace1.id, slug: 'startup-io' } },
    update: {},
    create: {
      workspaceId: workspace1.id,
      name: 'Startup.io',
      slug: 'startup-io',
      contact: 'dev@startupio.test',
    },
  });

  // Seed demo monitors for client1
  await prisma.monitor.upsert({
    where: { id: 'demo-monitor-homepage' },
    update: {},
    create: {
      id: 'demo-monitor-homepage',
      workspaceId: workspace1.id,
      clientId: client1.id,
      name: 'Acme Homepage',
      url: 'https://example.com',
      method: 'GET',
      expectedStatusCode: 200,
      intervalSeconds: 60,
      timeoutMs: 10000,
      status: 'UP',
      isActive: true,
      nextCheckAt: new Date(),
    },
  });

  await prisma.apiJourney.upsert({
    where: { id: 'demo-api-journey' },
    update: {},
    create: {
      id: 'demo-api-journey',
      workspaceId: workspace1.id,
      clientId: client1.id,
      name: 'Public API business check',
      description: 'Fetch a JSON document and verify its business identifier.',
      intervalSeconds: 300,
      timeoutMs: 10000,
      nextRunAt: new Date(),
      steps: {
        create: [
          {
            name: 'Fetch demo record',
            position: 1,
            method: 'GET',
            url: 'https://jsonplaceholder.typicode.com/todos/1',
            assertions: [
              { type: 'STATUS', operator: 'EQUALS', value: 200 },
              {
                type: 'JSON_PATH',
                path: '$.id',
                operator: 'EQUALS',
                value: 1,
              },
            ],
            extracts: [{ name: 'todoId', path: '$.id' }],
          },
        ],
      },
    },
  });

  await prisma.monitor.upsert({
    where: { id: 'demo-monitor-api' },
    update: {},
    create: {
      id: 'demo-monitor-api',
      workspaceId: workspace1.id,
      clientId: client1.id,
      name: 'Acme API Health',
      url: 'https://httpstat.us/200',
      method: 'GET',
      expectedStatusCode: 200,
      intervalSeconds: 300,
      timeoutMs: 5000,
      status: 'PENDING',
      isActive: true,
    },
  });

  await prisma.monitor.upsert({
    where: { id: 'demo-monitor-startup' },
    update: {},
    create: {
      id: 'demo-monitor-startup',
      workspaceId: workspace1.id,
      clientId: client2.id,
      name: 'Startup Landing',
      url: 'https://httpstat.us/503',
      method: 'GET',
      expectedStatusCode: 200,
      intervalSeconds: 180,
      timeoutMs: 10000,
      status: 'PENDING',
      isActive: true,
    },
  });

  // Seed a notification channel for workspace 1
  await prisma.notificationChannel.upsert({
    where: { id: 'demo-email-channel' },
    update: {},
    create: {
      id: 'demo-email-channel',
      workspaceId: workspace1.id,
      name: 'Default Email',
      type: 'EMAIL',
      config: { to: 'demo@uply.test' },
    },
  });

  // Seed a portal demo user (client-only account)
  const portalUser = await prisma.user.upsert({
    where: { email: 'client@acme.test' },
    update: { passwordHash },
    create: {
      email: 'client@acme.test',
      passwordHash,
      displayName: 'Acme Client User',
    },
  });

  await prisma.clientUser.upsert({
    where: { clientId_userId: { clientId: client1.id, userId: portalUser.id } },
    update: {},
    create: {
      clientId: client1.id,
      userId: portalUser.id,
    },
  });

  console.log(`Seeded portal user: ${portalUser.email} → client: ${client1.slug}`);
  console.log('Seeding finished.');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
