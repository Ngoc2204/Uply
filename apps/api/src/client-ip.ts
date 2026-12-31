import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * The visitor's IP, using only headers that a visitor cannot forge.
 *
 * - The web app proves itself with PROXY_SECRET and reports its visitor.
 * - Render sits behind Cloudflare, which always overwrites CF-Connecting-IP.
 * - Everywhere else Express resolves it through `trust proxy`.
 */
export function clientIp(request: Request) {
  const secret = process.env.PROXY_SECRET;
  const given = request.get('x-uply-proxy-secret');
  if (secret && given && sameSecret(given, secret)) {
    const visitor = request.get('x-uply-client-ip');
    if (visitor) return visitor;
  }
  if (process.env.RENDER) {
    const visitor = request.get('cf-connecting-ip');
    if (visitor) return visitor;
  }
  return request.ip;
}

@Injectable()
export class ClientIpThrottlerGuard extends ThrottlerGuard {
  protected getTracker(request: Request) {
    return Promise.resolve(clientIp(request) ?? 'unknown');
  }
}

function sameSecret(a: string, b: string) {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}
