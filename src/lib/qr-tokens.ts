// ============================================
// SECURE QR VERIFICATION TOKENS
// ============================================
// Tokens are random, expiring and single-use. Only the SHA-256 hash is stored;
// the raw token appears once in the QR code the user presents.

export const QR_TOKEN_TTL_MS = 10 * 60 * 1000; // 10 minutes

export interface QrTokenRecord {
  tokenHash: string;
  donationId: string;
  issuedBy: string;
  issuedTo: string;
  expiresAt: number;
  usedAt?: number | null;
  consumedBy?: string | null;
}

export interface QrTokenValidation {
  valid: boolean;
  reason: string;
}

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateQrToken(): string {
  return randomHex(32); // 256-bit token
}

export async function hashQrToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function isQrTokenExpired(record: Pick<QrTokenRecord, 'expiresAt'>, now: number = Date.now()): boolean {
  return now >= record.expiresAt;
}

/**
 * Validate a token record before consumption.
 * Single-use: a token with usedAt set is dead, even if not expired.
 */
export function validateQrTokenRecord(
  record: QrTokenRecord | null,
  presentedHash: string,
  now: number = Date.now()
): QrTokenValidation {
  if (!record) return { valid: false, reason: 'Token not found' };
  if (record.tokenHash !== presentedHash) return { valid: false, reason: 'Token mismatch' };
  if (record.usedAt) return { valid: false, reason: 'Token already used (single-use)' };
  if (isQrTokenExpired(record, now)) return { valid: false, reason: 'Token expired' };
  return { valid: true, reason: 'OK' };
}

export function buildQrToken(input: {
  donationId: string;
  issuedBy: string;
  issuedTo: string;
  now?: number;
}): { rawToken: string; record: Omit<QrTokenRecord, 'tokenHash'> & { expiresAt: number } } {
  const now = input.now ?? Date.now();
  return {
    rawToken: generateQrToken(),
    record: {
      donationId: input.donationId,
      issuedBy: input.issuedBy,
      issuedTo: input.issuedTo,
      expiresAt: now + QR_TOKEN_TTL_MS,
    },
  };
}
