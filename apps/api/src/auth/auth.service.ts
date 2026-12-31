import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import * as argon2 from 'argon2';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../database.service';
import type { LoginDto, RegisterDto } from './auth.dto';
import { Request } from 'express';

const REFRESH_SESSION_SECONDS = 60 * 60 * 24 * 7;

@Injectable()
export class AuthService {
  constructor(
    private readonly database: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  async register(input: RegisterDto, ipAddress?: string, userAgent?: string) {
    const database = await this.database.getClient();
    const email = input.email.trim().toLowerCase();
    const existing = await database.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await argon2.hash(input.password);
    const displayName = input.displayName.trim();
    const slugBase =
      displayName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 36) || 'workspace';
    const slug = `${slugBase}-${randomBytes(3).toString('hex')}`;

    const user = await database.$transaction(async (transaction) => {
      const createdUser = await transaction.user.create({
        data: { email, passwordHash, displayName },
        select: {
          id: true,
          email: true,
          displayName: true,
          createdAt: true,
        },
      });
      const workspace = await transaction.workspace.create({
        data: { name: `${displayName}'s workspace`, slug },
        select: { id: true },
      });
      await transaction.workspaceMember.create({
        data: {
          userId: createdUser.id,
          workspaceId: workspace.id,
          role: 'OWNER',
        },
      });
      return createdUser;
    });

    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });
    const refreshToken = await this.createRefreshSession(
      user.id,
      ipAddress,
      userAgent,
    );

    return { user, accessToken, refreshToken };
  }

  async login(input: LoginDto, ipAddress?: string, userAgent?: string) {
    const database = await this.database.getClient();
    const email = input.email.trim().toLowerCase();
    const user = await database.user.findUnique({
      where: { email },
    });

    if (!user || !(await argon2.verify(user.passwordHash, input.password))) {
      throw new UnauthorizedException('Email or password is incorrect');
    }

    const safeUser = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      createdAt: user.createdAt,
    };

    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });
    const refreshToken = await this.createRefreshSession(
      user.id,
      ipAddress,
      userAgent,
    );

    return {
      user: safeUser,
      accessToken,
      refreshToken,
    };
  }

  async refresh(
    refreshTokenStr: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const database = await this.database.getClient();
    const hash = await this.hashToken(refreshTokenStr);

    // In a real app we'd verify the exact tokenHash using argon2 if we saved a hash of the token
    // Wait, the prompt says "Refresh token is randomly generated, hash saved in DB (in RefreshSession)".
    // So we need to look up all active sessions and find the matching hash, or store the session ID in the cookie along with the token.
    // Easiest is: token = sessionId + '.' + randomBytes.

    // We will decode the token to get sessionId.
    const parts = refreshTokenStr.split('.');
    if (parts.length !== 2)
      throw new UnauthorizedException('Invalid refresh token');
    const [sessionId, tokenSecret] = parts;

    const session = await database.refreshSession.findUnique({
      where: { id: sessionId },
      include: { user: true },
    });

    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw new UnauthorizedException('Session is invalid or expired');
    }

    const isValid = await argon2.verify(session.tokenHash, tokenSecret);
    if (!isValid) {
      throw new UnauthorizedException('Session is invalid');
    }

    // Optionally revoke the old session and create a new one (refresh token rotation)
    await database.refreshSession.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });

    const accessToken = this.jwtService.sign({
      sub: session.user.id,
      email: session.user.email,
    });
    const newRefreshToken = await this.createRefreshSession(
      session.user.id,
      ipAddress,
      userAgent,
    );

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  async logout(refreshTokenStr: string) {
    if (!refreshTokenStr) return;
    const parts = refreshTokenStr.split('.');
    if (parts.length === 2) {
      const database = await this.database.getClient();
      await database.refreshSession
        .update({
          where: { id: parts[0] },
          data: { revokedAt: new Date() },
        })
        .catch(() => {});
    }
  }

  private async createRefreshSession(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const database = await this.database.getClient();
    const tokenSecret = randomBytes(32).toString('hex');
    const tokenHash = await argon2.hash(tokenSecret);

    const session = await database.refreshSession.create({
      data: {
        userId,
        tokenHash,
        ipAddress,
        userAgent,
        expiresAt: new Date(Date.now() + REFRESH_SESSION_SECONDS * 1000),
      },
    });

    return `${session.id}.${tokenSecret}`;
  }

  private async hashToken(token: string) {
    return argon2.hash(token);
  }
}
