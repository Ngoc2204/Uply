import { Injectable, Logger } from '@nestjs/common';
import { lookup } from 'node:dns/promises';
import { URL } from 'node:url';

const BLOCKED_CIDRS = [
  '127.0.0.0/8',
  '10.0.0.0/8',
  '172.16.0.0/12',
  '192.168.0.0/16',
  '169.254.0.0/16',
  '224.0.0.0/4',
  '0.0.0.0/8',
];

const BLOCKED_IPV6 = ['::1', 'fe80::/10', 'fc00::/7', 'fd00::/8'];

const BLOCKED_PORTS = new Set([
  21, 22, 25, 53, 110, 143, 465, 587, 993, 995, 3306, 5432, 6379, 27017,
]);

@Injectable()
export class SsrfService {
  private readonly logger = new Logger(SsrfService.name);

  validateUrl(urlStr: string): URL {
    let parsed: URL;

    try {
      parsed = new URL(urlStr);
    } catch {
      throw new SsrfError('Invalid URL');
    }

    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new SsrfError('Only http and https protocols are allowed');
    }

    if (parsed.username || parsed.password) {
      throw new SsrfError('Credentials in URL are not allowed');
    }

    const port = parsed.port
      ? parseInt(parsed.port, 10)
      : parsed.protocol === 'https:'
        ? 443
        : 80;
    if (BLOCKED_PORTS.has(port)) {
      throw new SsrfError(`Port ${port} is not allowed`);
    }

    return parsed;
  }

  async resolveAndValidate(hostname: string): Promise<string> {
    try {
      const addresses = await lookup(hostname, { all: true, family: 4 });
      for (const addr of addresses) {
        this.validateIp(addr.address);
      }
      return addresses[0].address;
    } catch (err) {
      if (err instanceof SsrfError) throw err;
      throw new SsrfError(`DNS resolution failed: ${(err as Error).message}`);
    }
  }

  validateIp(ip: string): void {
    if (ip === '127.0.0.1' || ip === '::1' || ip === '0.0.0.0') {
      throw new SsrfError(`Blocked IP: ${ip}`);
    }

    if (ip.startsWith('169.254.') || ip.startsWith('127.')) {
      throw new SsrfError(`Blocked IP range: ${ip}`);
    }

    if (ip.startsWith('10.')) {
      throw new SsrfError(`Private IP blocked: ${ip}`);
    }

    if (ip.startsWith('192.168.')) {
      throw new SsrfError(`Private IP blocked: ${ip}`);
    }

    // 172.16.0.0/12 = 172.16.0.0 - 172.31.255.255
    if (ip.startsWith('172.')) {
      const second = parseInt(ip.split('.')[1], 10);
      if (second >= 16 && second <= 31) {
        throw new SsrfError(`Private IP blocked: ${ip}`);
      }
    }
  }
}

export class SsrfError extends Error {
  constructor(message: string) {
    super(`SSRF blocked: ${message}`);
    this.name = 'SsrfError';
  }
}
