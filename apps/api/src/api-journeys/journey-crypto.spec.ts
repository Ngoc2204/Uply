import { createDecipheriv, createHash } from 'node:crypto';
import { encryptJourneySecret } from './journey-crypto';

describe('journey secret encryption', () => {
  const previous = process.env.JOURNEY_ENCRYPTION_KEY;

  beforeAll(() => {
    process.env.JOURNEY_ENCRYPTION_KEY =
      'test-key-that-is-longer-than-thirty-two-characters';
  });

  afterAll(() => {
    process.env.JOURNEY_ENCRYPTION_KEY = previous;
  });

  it('encrypts with authenticated AES-GCM and can recover the value', () => {
    const value = 'sensitive-api-token';
    const encrypted = encryptJourneySecret(value);
    expect(encrypted.encryptedValue).not.toContain(value);

    const key = createHash('sha256')
      .update(process.env.JOURNEY_ENCRYPTION_KEY!)
      .digest();
    const decipher = createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(encrypted.iv, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(encrypted.authTag, 'base64'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encrypted.encryptedValue, 'base64')),
      decipher.final(),
    ]).toString('utf8');
    expect(decrypted).toBe(value);
  });
});
