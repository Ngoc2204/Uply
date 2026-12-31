import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { lookup, type LookupAddress, type LookupOptions } from 'node:dns';
import { BlockList, isIP } from 'node:net';
import { Agent, fetch, type RequestInit, type Response } from 'undici';

const BLOCKED_ADDRESSES = new BlockList();
for (const [network, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10], // carrier-grade NAT
  ['127.0.0.0', 8],
  ['169.254.0.0', 16], // link-local and cloud metadata
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15], // benchmarking
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reserved and broadcast
] as const)
  BLOCKED_ADDRESSES.addSubnet(network, prefix, 'ipv4');
for (const [network, prefix] of [
  ['::', 128],
  ['::1', 128],
  ['64:ff9b::', 96], // NAT64 can reach private IPv4
  ['2002::', 16], // 6to4 can reach private IPv4
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
] as const)
  BLOCKED_ADDRESSES.addSubnet(network, prefix, 'ipv6');

const BLOCKED_PORTS = new Set([
  21, 22, 25, 53, 110, 143, 465, 587, 993, 995, 3306, 5432, 6379, 27017,
]);
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 5;

type LookupCallback = (
  error: Error | null,
  address?: string | LookupAddress[],
  family?: number,
) => void;

@Injectable()
export class SsrfService implements OnModuleDestroy {
  // Addresses are validated inside the socket's own DNS lookup, so the address
  // that was checked is the one connected to (no DNS-rebinding window).
  private readonly agent = new Agent({
    connect: {
      lookup: (hostname, options, callback) =>
        this.safeLookup(hostname, options, callback),
    },
  });

  /**
   * GET/HEAD-style fetch that validates every hop. With `redirect: 'error'`
   * redirects are rejected instead of followed.
   */
  async fetch(url: string, init: RequestInit = {}): Promise<Response> {
    let current = url;
    for (let hop = 0; ; hop += 1) {
      const target = this.validateUrl(current);
      const response = await this.send(target, {
        ...init,
        redirect: init.redirect === 'error' ? 'error' : 'manual',
        dispatcher: this.agent,
      });
      const location = response.headers.get('location');
      if (!REDIRECT_STATUSES.has(response.status) || !location) return response;

      await response.body?.cancel();
      if (hop >= MAX_REDIRECTS) throw new Error('Too many redirects');
      current = new URL(location, target).toString();
    }
  }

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

    if (parsed.port && BLOCKED_PORTS.has(Number(parsed.port))) {
      throw new SsrfError(`Port ${parsed.port} is not allowed`);
    }

    // Sockets skip the DNS lookup for literal IPs, so check those here.
    const host = parsed.hostname.replace(/^\[|\]$/g, '');
    if (isIP(host)) this.validateIp(host);

    return parsed;
  }

  validateIp(ip: string): void {
    const family = isIP(ip);
    if (
      !family ||
      BLOCKED_ADDRESSES.check(ip, family === 6 ? 'ipv6' : 'ipv4')
    ) {
      throw new SsrfError(`Blocked IP: ${ip}`);
    }
  }

  async onModuleDestroy() {
    await this.agent.close();
  }

  private async send(url: URL, init: RequestInit) {
    try {
      return await fetch(url, init);
    } catch (error) {
      // undici wraps lookup failures in a generic "fetch failed" TypeError.
      if (error instanceof Error && error.cause instanceof SsrfError)
        throw error.cause;
      throw error;
    }
  }

  private safeLookup(
    hostname: string,
    options: LookupOptions,
    callback: LookupCallback,
  ) {
    lookup(hostname, { ...options, all: true }, (error, addresses) => {
      if (error) return callback(error);
      try {
        for (const { address } of addresses) this.validateIp(address);
      } catch (blocked) {
        return callback(blocked as Error);
      }
      if (options.all) return callback(null, addresses);
      return callback(null, addresses[0].address, addresses[0].family);
    });
  }
}

export class SsrfError extends Error {
  constructor(message: string) {
    super(`SSRF blocked: ${message}`);
    this.name = 'SsrfError';
  }
}
