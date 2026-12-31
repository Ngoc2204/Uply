import type { Response } from 'undici';

export const MAX_BODY_BYTES = 1_000_000;

/** Reads at most `limit` bytes so a huge or endless response cannot exhaust memory. */
export async function readLimitedText(
  response: Response,
  limit = MAX_BODY_BYTES,
): Promise<{ text: string; bytes: number }> {
  if (!response.body) return { text: '', bytes: 0 };
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  // Leaving the loop early cancels the stream and closes the connection.
  for await (const value of response.body) {
    const chunk = value as Uint8Array;
    chunks.push(chunk.subarray(0, limit - bytes));
    bytes += chunk.byteLength;
    if (bytes >= limit) break;
  }
  bytes = Math.min(bytes, limit);
  return { text: new TextDecoder().decode(Buffer.concat(chunks)), bytes };
}
