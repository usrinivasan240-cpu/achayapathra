import { Firestore, addDoc, collection, serverTimestamp } from 'firebase/firestore';

export type AuditAction =
  | 'user.role_changed'
  | 'user.suspended'
  | 'user.activated'
  | 'user.verified'
  | 'user.rejected'
  | 'ngo.verified'
  | 'donor.verified'
  | 'volunteer.verified'
  | 'donation.status_changed'
  | 'donation.cancelled'
  | 'donation.created'
  | 'qr.token_created'
  | 'qr.token_consumed'
  | 'qr.token_rejected'
  | 'settings.updated'
  | 'rbac.permissions_updated'
  | 'complaint.resolved'
  | 'emergency.created'
  | 'login.denied'
  | 'role.assignment_denied';

export interface AuditEntry {
  actorUserId: string;
  actorRole?: string;
  action: AuditAction;
  resourceType: string;
  resourceId: string;
  metadata?: Record<string, unknown>;
  timestamp?: unknown;
}

/**
 * Append an audit record. Audit logs are append-only and readable only by
 * Super Admin (enforced in firestore.rules).
 */
export async function logAudit(firestore: Firestore, entry: AuditEntry): Promise<void> {
  try {
    await addDoc(collection(firestore, 'audit_logs'), {
      ...entry,
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    // Never let audit failures break the user flow, but surface them in the console.
    console.error('Failed to write audit log:', error);
  }
}
