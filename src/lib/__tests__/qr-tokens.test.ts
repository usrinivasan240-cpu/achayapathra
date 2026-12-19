import { describe, it, expect } from 'vitest';
import {
  generateQrToken,
  hashQrToken,
  validateQrTokenRecord,
  isQrTokenExpired,
  buildQrToken,
  QR_TOKEN_TTL_MS,
  QrTokenRecord,
} from '../qr-tokens';

const NOW = 1_800_000_000_000;

function record(overrides: Partial<QrTokenRecord> = {}): QrTokenRecord {
  return {
    tokenHash: 'abc123',
    donationId: 'don-1',
    issuedBy: 'donor-1',
    issuedTo: 'vol-1',
    expiresAt: NOW + 60_000,
    usedAt: null,
    consumedBy: null,
    ...overrides,
  };
}

describe('token generation', () => {
  it('produces 256-bit hex tokens', () => {
    const token = generateQrToken();
    expect(token).toMatch(/^[0-9a-f]{64}$/);
  });

  it('tokens are unique', () => {
    const tokens = new Set(Array.from({ length: 50 }, generateQrToken));
    expect(tokens.size).toBe(50);
  });

  it('hashing is deterministic and irreversible-looking', async () => {
    const token = 'deadbeef';
    const h1 = await hashQrToken(token);
    const h2 = await hashQrToken(token);
    expect(h1).toBe(h2);
    expect(h1).toMatch(/^[0-9a-f]{64}$/);
    expect(h1).not.toContain(token);
    expect(await hashQrToken('other')).not.toBe(h1);
  });
});

describe('single-use validation', () => {
  it('accepts a fresh matching record', () => {
    expect(validateQrTokenRecord(record(), 'abc123', NOW).valid).toBe(true);
  });

  it('rejects a missing record', () => {
    expect(validateQrTokenRecord(null, 'abc123', NOW).valid).toBe(false);
  });

  it('rejects a hash mismatch', () => {
    expect(validateQrTokenRecord(record(), 'wrong', NOW).valid).toBe(false);
  });

  it('rejects an expired token', () => {
    const r = validateQrTokenRecord(record({ expiresAt: NOW - 1 }), 'abc123', NOW);
    expect(r.valid).toBe(false);
    expect(r.reason).toMatch(/expired/i);
  });

  it('rejects a reused token even if not expired', () => {
    const r = validateQrTokenRecord(record({ usedAt: NOW - 1000 }), 'abc123', NOW);
    expect(r.valid).toBe(false);
    expect(r.reason).toMatch(/already used/i);
  });

  it('isQrTokenExpired boundary', () => {
    expect(isQrTokenExpired({ expiresAt: NOW }, NOW)).toBe(true);
    expect(isQrTokenExpired({ expiresAt: NOW + 1 }, NOW)).toBe(false);
  });
});

describe('token issuance', () => {
  it('expires after the TTL', () => {
    const { rawToken, record: rec } = buildQrToken({ donationId: 'd', issuedBy: 'a', issuedTo: 'b', now: NOW });
    expect(rawToken).toMatch(/^[0-9a-f]{64}$/);
    expect(rec.expiresAt).toBe(NOW + QR_TOKEN_TTL_MS);
  });
});
