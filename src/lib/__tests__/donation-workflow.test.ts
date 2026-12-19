import { describe, it, expect } from 'vitest';
import {
  isValidTransition,
  validateTransition,
  mapLegacyStatus,
  toLegacyStatus,
  DONATION_STATES,
  TERMINAL_STATES,
} from '../donation-workflow';

const donation = { donorId: 'donor-1', ngoId: undefined, volunteerId: undefined };

describe('transition graph', () => {
  it('allows the happy path', () => {
    expect(isValidTransition('DRAFT', 'AVAILABLE')).toBe(true);
    expect(isValidTransition('AVAILABLE', 'RESERVED')).toBe(true);
    expect(isValidTransition('RESERVED', 'ASSIGNED')).toBe(true);
    expect(isValidTransition('ASSIGNED', 'COLLECTED')).toBe(true);
    expect(isValidTransition('COLLECTED', 'DELIVERED')).toBe(true);
  });

  it('terminal states have no outgoing transitions', () => {
    for (const state of TERMINAL_STATES) {
      for (const to of DONATION_STATES) {
        expect(isValidTransition(state, to), `${state} → ${to}`).toBe(false);
      }
    }
  });

  it('rejects arbitrary jumps', () => {
    expect(isValidTransition('AVAILABLE', 'DELIVERED')).toBe(false);
    expect(isValidTransition('DRAFT', 'COLLECTED')).toBe(false);
  });
});

describe('actor-level checks', () => {
  it('donor owner can publish their donation', () => {
    const r = validateTransition('DRAFT', 'AVAILABLE', {
      actorRole: 'INDIVIDUAL_DONOR',
      actorUserId: 'donor-1',
      donation,
    });
    expect(r.allowed).toBe(true);
  });

  it('another donor cannot publish someone else’s donation', () => {
    const r = validateTransition('DRAFT', 'AVAILABLE', {
      actorRole: 'INDIVIDUAL_DONOR',
      actorUserId: 'donor-2',
      donation,
    });
    expect(r.allowed).toBe(false);
  });

  it('NGO can claim an available donation', () => {
    const r = validateTransition('AVAILABLE', 'RESERVED', {
      actorRole: 'NGO',
      actorUserId: 'ngo-1',
      donation,
    });
    expect(r.allowed).toBe(true);
  });

  it('a donor cannot claim a donation as an NGO', () => {
    const r = validateTransition('AVAILABLE', 'RESERVED', {
      actorRole: 'INDIVIDUAL_DONOR',
      actorUserId: 'donor-1',
      donation,
    });
    expect(r.allowed).toBe(false);
  });

  it('assigned volunteer can mark collection', () => {
    const r = validateTransition('ASSIGNED', 'COLLECTED', {
      actorRole: 'VOLUNTEER',
      actorUserId: 'vol-1',
      donation: { ...donation, volunteerId: 'vol-1' },
    });
    expect(r.allowed).toBe(true);
  });

  it('unassigned volunteer cannot mark collection', () => {
    const r = validateTransition('ASSIGNED', 'COLLECTED', {
      actorRole: 'VOLUNTEER',
      actorUserId: 'vol-2',
      donation: { ...donation, volunteerId: 'vol-1' },
    });
    expect(r.allowed).toBe(false);
  });

  it('delivery requires verification', () => {
    const base = {
      actorRole: 'VOLUNTEER' as const,
      actorUserId: 'vol-1',
      donation: { ...donation, volunteerId: 'vol-1' },
    };
    expect(validateTransition('COLLECTED', 'DELIVERED', base).allowed).toBe(false);
    expect(
      validateTransition('COLLECTED', 'DELIVERED', { ...base, hasDeliveryVerification: true }).allowed
    ).toBe(true);
  });

  it('admins can override', () => {
    const r = validateTransition('DISPUTED', 'CANCELLED', {
      actorRole: 'SUPER_ADMIN',
      actorUserId: 'admin-1',
      donation,
    });
    expect(r.allowed).toBe(true);
  });
});

describe('legacy status mapping', () => {
  it('maps old statuses into the state machine', () => {
    expect(mapLegacyStatus('Available')).toBe('AVAILABLE');
    expect(mapLegacyStatus('Claimed')).toBe('RESERVED');
    expect(mapLegacyStatus('Picked Up')).toBe('COLLECTED');
    expect(mapLegacyStatus('Delivered')).toBe('DELIVERED');
    expect(mapLegacyStatus('Biogas')).toBe('CANCELLED');
    expect(mapLegacyStatus('unknown')).toBe('DRAFT');
  });

  it('round-trips known states', () => {
    expect(toLegacyStatus('AVAILABLE')).toBe('Available');
    expect(toLegacyStatus('DELIVERED')).toBe('Delivered');
  });
});
