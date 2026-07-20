import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { ClientsModule } from './clients/clients.module';
import { MonitorsModule } from './monitors/monitors.module';
import { AuditModule } from './audit/audit.module';
import { DatabaseService } from './database.service';

@Module({
  imports: [AuthModule, WorkspacesModule, ClientsModule, MonitorsModule, AuditModule],
  controllers: [AppController],
  providers: [DatabaseService],
})
export class AppModule {}
