import { createDecipheriv, createHash } from 'node:crypto';

export function decryptJourneySecret(input: {
  encryptedValue: string;
  iv: string;
  authTag: string;
}) {
  const source =
    process.env.JOURNEY_ENCRYPTION_KEY ?? process.env.JWT_ACCESS_SECRET;
  if (!source || source.length < 32) {
    throw new Error(
      'JOURNEY_ENCRYPTION_KEY must contain at least 32 characters',
    );
  }
  const key = createHash('sha256').update(source).digest();
  const decipher = createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(input.iv, 'base64'),
  );
  decipher.setAuthTag(Buffer.from(input.authTag, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(input.encryptedValue, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}
