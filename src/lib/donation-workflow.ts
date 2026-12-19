import { RoleCode } from './rbac';

// ============================================
// DONATION LIFECYCLE STATE MACHINE
// ============================================
// Statuses can only move along validated transitions - never arbitrary updates.

export const DONATION_STATES = [
  'DRAFT', 'AVAILABLE', 'RESERVED', 'ASSIGNED', 'COLLECTED',
  'DELIVERED', 'CANCELLED', 'EXPIRED', 'REJECTED', 'DISPUTED',
] as const;

export type DonationState = (typeof DONATION_STATES)[number];

// Terminal states can never be reopened by an ordinary user action.
export const TERMINAL_STATES: readonly DonationState[] = ['DELIVERED', 'CANCELLED', 'EXPIRED', 'REJECTED'];

export const DONATION_TRANSITIONS: Record<DonationState, readonly DonationState[]> = {
  DRAFT: ['AVAILABLE', 'CANCELLED'],
  AVAILABLE: ['RESERVED', 'CANCELLED', 'EXPIRED'],
  RESERVED: ['ASSIGNED', 'AVAILABLE', 'CANCELLED', 'DISPUTED'],
  ASSIGNED: ['COLLECTED', 'RESERVED', 'CANCELLED', 'DISPUTED'],
  COLLECTED: ['DELIVERED', 'DISPUTED'],
  DELIVERED: [],
  CANCELLED: [],
  EXPIRED: [],
  REJECTED: [],
  DISPUTED: ['DELIVERED', 'CANCELLED', 'AVAILABLE'],
};

export function isValidTransition(from: DonationState, to: DonationState): boolean {
  return DONATION_TRANSITIONS[from]?.includes(to) ?? false;
}

export interface TransitionContext {
  actorRole: RoleCode;
  actorUserId: string;
  donation: {
    donorId?: string;
    ngoId?: string;
    volunteerId?: string;
    claimedBy?: string;
  };
  hasDeliveryVerification?: boolean;
}

export interface TransitionResult {
  allowed: boolean;
  reason: string;
}

const ADMIN_ROLES: readonly RoleCode[] = ['SUPER_ADMIN', 'PLATFORM_ADMIN'];

/**
 * Validate a status transition for a specific actor and donation.
 * This mirrors the rules that firestore.rules enforces at the database level.
 */
export function validateTransition(
  from: DonationState,
  to: DonationState,
  ctx: TransitionContext
): TransitionResult {
  if (!isValidTransition(from, to)) {
    return { allowed: false, reason: `Invalid transition ${from} → ${to}` };
  }

  const { actorRole, actorUserId, donation } = ctx;

  if (ADMIN_ROLES.includes(actorRole)) {
    return { allowed: true, reason: 'Administrator override' };
  }

  const isDonorOwner = donation.donorId === actorUserId;
  const isAssignedNgo = donation.ngoId === actorUserId || donation.claimedBy === actorUserId;
  const isAssignedVolunteer = donation.volunteerId === actorUserId;

  switch (to) {
    case 'AVAILABLE':
      return isDonorOwner
        ? { allowed: true, reason: 'Donor publishes donation' }
        : { allowed: false, reason: 'Only the donor can publish this donation' };

    case 'RESERVED':
      return actorRole === 'NGO' && !donation.ngoId
        ? { allowed: true, reason: 'NGO claims available donation' }
        : { allowed: false, reason: 'Only an NGO can claim an available donation' };

    case 'ASSIGNED':
      return isAssignedNgo && actorRole === 'NGO'
        ? { allowed: true, reason: 'NGO assigns a volunteer' }
        : { allowed: false, reason: 'Only the receiving NGO can assign volunteers' };

    case 'COLLECTED':
      return isAssignedVolunteer || isAssignedNgo
        ? { allowed: true, reason: 'Pickup by assigned volunteer/NGO' }
        : { allowed: false, reason: 'Only the assigned volunteer or NGO can mark pickup' };

    case 'DELIVERED':
      if (!ctx.hasDeliveryVerification) {
        return { allowed: false, reason: 'Delivery requires QR/photo verification' };
      }
      return isAssignedVolunteer || isAssignedNgo
        ? { allowed: true, reason: 'Verified delivery' }
        : { allowed: false, reason: 'Only the assigned volunteer or NGO can deliver' };

    case 'CANCELLED':
      return isDonorOwner
        ? { allowed: true, reason: 'Donor cancels own donation' }
        : { allowed: false, reason: 'Only the donor (or an admin) can cancel' };

    case 'EXPIRED':
      return { allowed: false, reason: 'Expiry is set by the system' };

    default:
      return { allowed: false, reason: 'Transition requires administrator action' };
  }
}

// ============================================
// LEGACY STATUS MAPPING
// ============================================

export type LegacyDonationStatus =
  | 'Pending' | 'Available' | 'Claimed' | 'Picked Up' | 'Delivered'
  | 'Expired' | 'Redirected' | 'Biogas' | 'Fertilizer';

const LEGACY_STATUS_MAP: Record<LegacyDonationStatus, DonationState> = {
  Pending: 'DRAFT',
  Available: 'AVAILABLE',
  Claimed: 'RESERVED',
  'Picked Up': 'COLLECTED',
  Delivered: 'DELIVERED',
  Expired: 'EXPIRED',
  Redirected: 'CANCELLED',
  Biogas: 'CANCELLED',
  Fertilizer: 'CANCELLED',
};

export function mapLegacyStatus(status: string): DonationState {
  return LEGACY_STATUS_MAP[status as LegacyDonationStatus] ?? 'DRAFT';
}

export function toLegacyStatus(state: DonationState): LegacyDonationStatus {
  const entry = Object.entries(LEGACY_STATUS_MAP).find(([, v]) => v === state);
  return (entry?.[0] as LegacyDonationStatus) ?? 'Pending';
}
