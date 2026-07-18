import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  createHmac,
  randomBytes,
  scrypt as nodeScrypt,
  timingSafeEqual,
} from 'node:crypto';
import { DatabaseService } from '../database.service';
import type { LoginDto, RegisterDto } from './auth.dto';

const SESSION_SECONDS = 60 * 60 * 24 * 7;

type SessionPayload = {
  sub: string;
  email: string;
  iat: number;
  exp: number;
};

function deriveKey(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    nodeScrypt(password, salt, 64, (error, key) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(key);
    });
  });
}

function encode(value: object | string) {
  const content = typeof value === 'string' ? value : JSON.stringify(value);
  return Buffer.from(content).toString('base64url');
}

@Injectable()
export class AuthService {
  constructor(private readonly database: DatabaseService) {}

  async register(input: RegisterDto) {
    const database = await this.database.getClient();
    const email = input.email.trim().toLowerCase();
    const existing = await database.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await this.hashPassword(input.password);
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

    return { user, token: this.createSession(user.id, user.email) };
  }

  async login(input: LoginDto) {
    const database = await this.database.getClient();
    const email = input.email.trim().toLowerCase();
    const user = await database.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        displayName: true,
        passwordHash: true,
        createdAt: true,
      },
    });

    if (
      !user ||
      !(await this.verifyPassword(input.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Email or password is incorrect');
    }

    const safeUser = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      createdAt: user.createdAt,
    };
    return {
      user: safeUser,
      token: this.createSession(user.id, user.email),
    };
  }

  async getSessionUser(token?: string) {
    if (!token) {
      throw new UnauthorizedException('Sign in to continue');
    }

    const payload = this.verifySession(token);
    const database = await this.database.getClient();
    const user = await database.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        displayName: true,
        createdAt: true,
        memberships: {
          take: 1,
          select: {
            role: true,
            workspace: {
              select: { id: true, name: true, slug: true },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Session is no longer valid');
    }
    return user;
  }

  async hashPassword(password: string) {
    const salt = randomBytes(16).toString('hex');
    const hash = await deriveKey(password, salt);
    return `scrypt$${salt}$${hash.toString('hex')}`;
  }

  async verifyPassword(password: string, stored: string) {
    const [algorithm, salt, hashHex] = stored.split('$');
    if (algorithm !== 'scrypt' || !salt || !hashHex) return false;
    const expected = Buffer.from(hashHex, 'hex');
    const actual = await deriveKey(password, salt);
    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  }

  private createSession(userId: string, email: string) {
    const now = Math.floor(Date.now() / 1000);
    const payload: SessionPayload = {
      sub: userId,
      email,
      iat: now,
      exp: now + SESSION_SECONDS,
    };
    const unsigned = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}`;
    return `${unsigned}.${this.sign(unsigned)}`;
  }

  private verifySession(token: string) {
    const [header, payload, signature] = token.split('.');
    if (!header || !payload || !signature) {
      throw new UnauthorizedException('Session is invalid');
    }

    const unsigned = `${header}.${payload}`;
    const expected = Buffer.from(this.sign(unsigned));
    const actual = Buffer.from(signature);
    if (
      expected.length !== actual.length ||
      !timingSafeEqual(expected, actual)
    ) {
      throw new UnauthorizedException('Session is invalid');
    }

    try {
      const parsed = JSON.parse(
        Buffer.from(payload, 'base64url').toString('utf8'),
      ) as SessionPayload;
      if (!parsed.sub || parsed.exp <= Math.floor(Date.now() / 1000)) {
        throw new Error('expired');
      }
      return parsed;
    } catch {
      throw new UnauthorizedException('Session has expired');
    }
  }

  private sign(value: string) {
    const secret = process.env.JWT_ACCESS_SECRET;
    if (!secret || secret.length < 32) {
      throw new Error('JWT_ACCESS_SECRET must contain at least 32 characters');
    }
    return createHmac('sha256', secret).update(value).digest('base64url');
  }
}
