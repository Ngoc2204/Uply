import { PrismaClient } from '../src/generated/client/index.js';


const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding...');
  
  // Seed User with argon2 hash of 'password123'
  const passwordHash = '$argon2id$v=19$m=65536,t=3,p=4$pct7jLlg1u1ThD/QoppToQ$VqR/WG+JnIgBS68uX0WKZOLr8q2GrmDT8G025AB0+yI';
  const user = await prisma.user.upsert({
    where: { email: 'demo@uply.test' },
    update: {},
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
  const portalPasswordHash = '$argon2id$v=19$m=65536,t=3,p=4$pct7jLlg1u1ThD/QoppToQ$VqR/WG+JnIgBS68uX0WKZOLr8q2GrmDT8G025AB0+yI';
  const portalUser = await prisma.user.upsert({
    where: { email: 'client@acme.test' },
    update: {},
    create: {
      email: 'client@acme.test',
      passwordHash: portalPasswordHash,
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
