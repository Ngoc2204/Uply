import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { DatabaseService } from './database.service';

@Module({
  imports: [AuthModule, WorkspacesModule],
  controllers: [AppController],
  providers: [DatabaseService],
})
export class AppModule {}
