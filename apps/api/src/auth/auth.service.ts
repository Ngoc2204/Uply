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

const REFRESH_SESSION_SECONDS = 60 * 60 * 24 * 7;
// Two tabs can refresh with the same cookie at the same moment. Only a replay
// later than this is treated as a stolen token.
const REUSE_GRACE_MS = 10_000;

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
      // Without a channel the workspace would never receive an alert.
      await transaction.notificationChannel.create({
        data: {
          workspaceId: workspace.id,
          name: 'Owner email',
          config: { to: email },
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
    const session = await this.findSession(refreshTokenStr);

    if (!session || session.expiresAt < new Date()) {
      throw new UnauthorizedException('Session is invalid or expired');
    }

    if (session.revokedAt) {
      // A rotated token came back: someone else holds a copy, so end every
      // session of this user.
      if (Date.now() - session.revokedAt.getTime() > REUSE_GRACE_MS) {
        await database.refreshSession.updateMany({
          where: { userId: session.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      throw new UnauthorizedException('Session is invalid or expired');
    }

    // Conditional update: of two concurrent refreshes only one can rotate.
    const { count } = await database.refreshSession.updateMany({
      where: { id: session.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (count === 0) {
      throw new UnauthorizedException('Session is invalid or expired');
    }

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
    const session = await this.findSession(refreshTokenStr);
    if (!session) return;
    const database = await this.database.getClient();
    await database.refreshSession.updateMany({
      where: { id: session.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /** Tokens are `<sessionId>.<secret>`; only a hash of the secret is stored. */
  private async findSession(refreshToken: string) {
    const [sessionId, secret, ...rest] = refreshToken.split('.');
    if (!sessionId || !secret || rest.length) return null;

    const database = await this.database.getClient();
    const session = await database.refreshSession.findUnique({
      where: { id: sessionId },
      include: { user: true },
    });
    if (!session || !(await argon2.verify(session.tokenHash, secret))) {
      return null;
    }
    return session;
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
}
