import { Injectable, OnModuleDestroy } from '@nestjs/common';
import type { DatabaseClient } from '@uply/database';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private instance?: Promise<DatabaseClient>;

  getClient() {
    this.instance ??= import('@uply/database').then(({ createPrismaClient }) =>
      createPrismaClient(),
    );
    return this.instance;
  }

  async onModuleDestroy() {
    const client = await this.instance;
    await client?.$disconnect();
  }
}
