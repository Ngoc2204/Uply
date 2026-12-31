import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { ClientIpThrottlerGuard } from './client-ip';
import { AuthModule } from './auth/auth.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { ClientsModule } from './clients/clients.module';
import { MonitorsModule } from './monitors/monitors.module';
import { AuditModule } from './audit/audit.module';
import { PortalModule } from './portal/portal.module';
import { DatabaseService } from './database.service';
import { ApiJourneysModule } from './api-journeys/api-journeys.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 20 }]),
    AuthModule,
    WorkspacesModule,
    ClientsModule,
    MonitorsModule,
    AuditModule,
    PortalModule,
    ApiJourneysModule,
  ],
  controllers: [AppController],
  providers: [
    DatabaseService,
    { provide: APP_GUARD, useClass: ClientIpThrottlerGuard },
  ],
})
export class AppModule {}
