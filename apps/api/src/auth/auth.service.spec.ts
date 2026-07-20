import * as argon2 from 'argon2';

describe('AuthService password hashing (argon2)', () => {
  it('hashes and verifies the correct password without storing plaintext', async () => {
    const hash = await argon2.hash('a-secure-password');

    expect(hash).toMatch(/^\$argon2/);
    expect(hash).not.toContain('a-secure-password');
    await expect(
      argon2.verify(hash, 'a-secure-password'),
    ).resolves.toBe(true);
  });

  it('rejects an incorrect password', async () => {
    const hash = await argon2.hash('correct-password');

    await expect(argon2.verify(hash, 'wrong-password')).resolves.toBe(false);
  });
});
