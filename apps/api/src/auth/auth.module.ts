import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { jwtAccessSecret } from './jwt-secret';
import { JwtStrategy } from './jwt.strategy';
import { DatabaseService } from '../database.service';

@Module({
  imports: [
    PassportModule,
    JwtModule.register({
      secret: jwtAccessSecret(),
      signOptions: { expiresIn: '15m' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, DatabaseService],
})
export class AuthModule {}
