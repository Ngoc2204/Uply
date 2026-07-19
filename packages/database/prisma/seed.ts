import { PrismaClient } from '../src/generated/client/index.js';
import * as crypto from 'crypto';
import * as util from 'util';

const scrypt = util.promisify(crypto.scrypt);

async function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${hash.toString('hex')}`;
}

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding...');
  
  // Seed User
  const passwordHash = await hashPassword('password123');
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
