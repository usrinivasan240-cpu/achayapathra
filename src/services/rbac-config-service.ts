import { Firestore, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { RoleOverrides } from '@/lib/rbac';
import { logAudit } from '@/lib/audit';

export const RBAC_CONFIG_COLLECTION = 'rbac_config';
export const RBAC_ROLE_PERMISSIONS_DOC = 'role_permissions';

export interface RbacConfigDoc {
  overrides?: RoleOverrides;
  updatedAt?: unknown;
  updatedBy?: string;
}

export function rbacConfigDocRef(firestore: Firestore) {
  return doc(firestore, RBAC_CONFIG_COLLECTION, RBAC_ROLE_PERMISSIONS_DOC);
}

/**
 * Persist the full override map. Writes are Super Admin only
 * (enforced in firestore.rules) and always audited.
 */
export async function saveRoleOverrides(
  firestore: Firestore,
  actor: { uid: string; role: string },
  overrides: RoleOverrides
): Promise<void> {
  await setDoc(
    rbacConfigDocRef(firestore),
    { overrides, updatedAt: serverTimestamp(), updatedBy: actor.uid },
    { merge: true }
  );
  await logAudit(firestore, {
    actorUserId: actor.uid,
    actorRole: actor.role,
    action: 'rbac.permissions_updated',
    resourceType: 'rbac_config',
    resourceId: RBAC_ROLE_PERMISSIONS_DOC,
    metadata: { roles: Object.keys(overrides) },
  });
}
