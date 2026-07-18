import { AuthService } from './auth.service';
import { DatabaseService } from '../database.service';

jest.mock('../database.service', () => ({
  DatabaseService: class DatabaseService {},
}));

describe('AuthService password hashing', () => {
  const service = new AuthService({} as DatabaseService);

  it('verifies the correct password without storing plaintext', async () => {
    const hash = await service.hashPassword('a-secure-password');

    expect(hash).toMatch(/^scrypt\$/);
    expect(hash).not.toContain('a-secure-password');
    await expect(
      service.verifyPassword('a-secure-password', hash),
    ).resolves.toBe(true);
  });

  it('rejects an incorrect password', async () => {
    const hash = await service.hashPassword('correct-password');

    await expect(service.verifyPassword('wrong-password', hash)).resolves.toBe(
      false,
    );
  });
});
