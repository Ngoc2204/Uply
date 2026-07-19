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
