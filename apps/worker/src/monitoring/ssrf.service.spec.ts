import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { readLimitedText } from './http-body';
import { SsrfError, SsrfService } from './ssrf.service';

describe('SsrfService', () => {
  const service = new SsrfService();
  afterAll(() => service.onModuleDestroy());

  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '100.64.0.1',
    '169.254.169.254',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '224.0.0.1',
    '255.255.255.255',
    '0.0.0.0',
    '::1',
    '::',
    'fe80::1',
    'fd00::1',
    '::ffff:127.0.0.1',
    '64:ff9b::7f00:1',
    'not-an-ip',
  ])('blocks %s', (ip) => {
    expect(() => service.validateIp(ip)).toThrow(SsrfError);
  });

  it.each(['1.1.1.1', '172.15.0.1', '172.32.0.1', '2606:4700::1111'])(
    'allows public address %s',
    (ip) => {
      expect(() => service.validateIp(ip)).not.toThrow();
    },
  );

  it.each([
    'ftp://example.com',
    'http://user:pass@example.com',
    'http://example.com:6379',
    'http://127.0.0.1',
    'http://2130706433', // 127.0.0.1 as an integer
    'http://0x7f.1',
    'http://[::1]',
    'http://[::ffff:169.254.169.254]',
    'example.com',
  ])('rejects URL %s', (url) => {
    expect(() => service.validateUrl(url)).toThrow(SsrfError);
  });

  it('blocks a hostname that resolves to a private address', async () => {
    await expect(service.fetch('http://localhost:8080')).rejects.toThrow(
      SsrfError,
    );
  });
});

describe('SsrfService.fetch', () => {
  class LoopbackSsrfService extends SsrfService {
    validateIp(ip: string) {
      if (ip !== '127.0.0.1') super.validateIp(ip);
    }
  }
  const service = new LoopbackSsrfService();
  let server: Server;
  let base: string;

  beforeAll(async () => {
    server = createServer((req, res) => {
      const redirects: Record<string, string> = {
        '/to-metadata': 'http://169.254.169.254/latest/meta-data',
        '/to-ok': '/ok',
        '/loop': '/loop',
      };
      const location = redirects[req.url ?? ''];
      if (location) res.writeHead(302, { location }).end();
      else if (req.url === '/large') res.end('x'.repeat(50_000));
      else res.end('ok');
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', () => resolve()),
    );
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => {
    await service.onModuleDestroy();
    await new Promise((resolve) => server.close(resolve));
  });

  it('follows a safe redirect', async () => {
    const response = await service.fetch(`${base}/to-ok`);
    expect(await response.text()).toBe('ok');
  });

  it('blocks a redirect to the cloud metadata address', async () => {
    await expect(service.fetch(`${base}/to-metadata`)).rejects.toThrow(
      SsrfError,
    );
  });

  it('stops redirect loops', async () => {
    await expect(service.fetch(`${base}/loop`)).rejects.toThrow(
      'Too many redirects',
    );
  });

  it('refuses redirects when asked to', async () => {
    await expect(
      service.fetch(`${base}/to-ok`, { redirect: 'error' }),
    ).rejects.toThrow('fetch failed');
  });

  it('reads no more of the body than the limit', async () => {
    const response = await service.fetch(`${base}/large`);
    const { text, bytes } = await readLimitedText(response, 1_000);
    expect(text).toHaveLength(1_000);
    expect(bytes).toBe(1_000);
  });
});
