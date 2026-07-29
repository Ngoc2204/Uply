import { createCipheriv, createHash, randomBytes } from 'node:crypto';

export type EncryptedSecret = {
  encryptedValue: string;
  iv: string;
  authTag: string;
};

export function encryptJourneySecret(value: string): EncryptedSecret {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(value, 'utf8'),
    cipher.final(),
  ]);
  return {
    encryptedValue: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: cipher.getAuthTag().toString('base64'),
  };
}

function encryptionKey() {
  const source =
    process.env.JOURNEY_ENCRYPTION_KEY ?? process.env.JWT_ACCESS_SECRET;
  if (!source || source.length < 32) {
    throw new Error(
      'JOURNEY_ENCRYPTION_KEY must contain at least 32 characters',
    );
  }
  return createHash('sha256').update(source).digest();
}
