// Firestore security-rules tests. Run against the emulator:
//   firebase emulators:exec --only firestore --project achyapathra "npx vitest run test/firestore-rules.test.ts"
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, beforeEach, describe, it } from 'vitest';
import {
  initializeTestEnvironment,
  RulesTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  where,
} from 'firebase/firestore';

let env: RulesTestEnvironment;

const DONOR = { role: 'donor', rbacRoleCode: 'INDIVIDUAL_DONOR', accountStatus: 'active', displayName: 'Donor' };
const VOLUNTEER = { role: 'volunteer', rbacRoleCode: 'VOLUNTEER', accountStatus: 'active', displayName: 'Vol' };
const PLATFORM_ADMIN = { rbacRoleCode: 'PLATFORM_ADMIN', accountStatus: 'active', displayName: 'PA' };
const SUPER_ADMIN = { rbacRoleCode: 'SUPER_ADMIN', accountStatus: 'active', displayName: 'SA' };
const SUSPENDED = { rbacRoleCode: 'INDIVIDUAL_DONOR', accountStatus: 'suspended', displayName: 'Bad' };

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'achyapathra',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', 'donor1'), DONOR);
    await setDoc(doc(db, 'users', 'donor2'), DONOR);
    await setDoc(doc(db, 'users', 'vol1'), VOLUNTEER);
    await setDoc(doc(db, 'users', 'pa1'), PLATFORM_ADMIN);
    await setDoc(doc(db, 'users', 'sa1'), SUPER_ADMIN);
    await setDoc(doc(db, 'users', 'bad1'), SUSPENDED);
  });
});

const as = (uid: string, claims: Record<string, unknown> = {}) => env.authenticatedContext(uid, claims).firestore();
const guest = () => env.unauthenticatedContext().firestore();

describe('users collection', () => {
  it('guest cannot read users', async () => {
    await assertFails(getDoc(doc(guest(), 'users', 'donor1')));
  });

  it('user reads own doc but not others', async () => {
    await assertSucceeds(getDoc(doc(as('donor1'), 'users', 'donor1')));
    await assertFails(getDoc(doc(as('donor1'), 'users', 'donor2')));
  });

  it('donor cannot list all users', async () => {
    await assertFails(getDocs(collection(as('donor1'), 'users')));
  });

  it('admin can list users', async () => {
    await assertSucceeds(getDocs(collection(as('pa1'), 'users')));
  });

  it('donor cannot promote themselves to SUPER_ADMIN', async () => {
    await assertFails(updateDoc(doc(as('donor1'), 'users', 'donor1'), { rbacRoleCode: 'SUPER_ADMIN' }));
  });

  it('donor cannot touch the legacy role field', async () => {
    await assertFails(updateDoc(doc(as('donor1'), 'users', 'donor1'), { role: 'admin' }));
  });

  it('donor cannot change own account status', async () => {
    await assertFails(updateDoc(doc(as('donor1'), 'users', 'donor1'), { accountStatus: 'pending_verification' }));
  });

  it('donor can edit their own profile fields', async () => {
    await assertSucceeds(updateDoc(doc(as('donor1'), 'users', 'donor1'), { displayName: 'New Name' }));
  });

  it('platform admin cannot mint SUPER_ADMIN', async () => {
    await assertFails(updateDoc(doc(as('pa1'), 'users', 'donor1'), { rbacRoleCode: 'SUPER_ADMIN' }));
  });

  it('platform admin cannot modify a super admin account', async () => {
    await assertFails(updateDoc(doc(as('pa1'), 'users', 'sa1'), { accountStatus: 'suspended' }));
  });

  it('platform admin cannot change their own role', async () => {
    await assertFails(updateDoc(doc(as('pa1'), 'users', 'pa1'), { rbacRoleCode: 'SUPER_ADMIN' }));
  });

  it('super admin can assign a valid role to another user', async () => {
    await assertSucceeds(updateDoc(doc(as('sa1'), 'users', 'donor1'), { rbacRoleCode: 'NGO' }));
  });

  it('super admin cannot assign an invalid role', async () => {
    await assertFails(updateDoc(doc(as('sa1'), 'users', 'donor1'), { rbacRoleCode: 'HACKER' }));
  });

  it('suspended user cannot write', async () => {
    await assertFails(updateDoc(doc(as('bad1'), 'users', 'bad1'), { displayName: 'still me?' }));
  });

  it('nobody can delete users except super admin', async () => {
    const { deleteDoc } = await import('firebase/firestore');
    await assertFails(deleteDoc(doc(as('pa1'), 'users', 'donor1')));
  });
});

describe('donations collection', () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'donations', 'd1'), {
        donorId: 'donor1', status: 'Available', foodName: 'Rice', quantity: '10kg',
      });
      await setDoc(doc(db, 'donations', 'd2'), {
        donorId: 'donor2', status: 'Claimed', foodName: 'Dal', quantity: '5kg',
        volunteerId: 'vol1', claimedBy: 'vol1',
      });
    });
  });

  it('donor creates a donation for themselves', async () => {
    await assertSucceeds(
      setDoc(doc(as('donor1'), 'donations', 'new1'), { donorId: 'donor1', status: 'Pending', foodName: 'X' })
    );
  });

  it('donor cannot create a donation in someone else’s name', async () => {
    await assertFails(
      setDoc(doc(as('donor1'), 'donations', 'new2'), { donorId: 'donor2', status: 'Pending', foodName: 'X' })
    );
  });

  it('donor cannot edit another donor’s donation', async () => {
    await assertFails(updateDoc(doc(as('donor2'), 'donations', 'd1'), { description: 'mine now' }));
  });

  it('donor cannot jump status to Delivered', async () => {
    await assertFails(updateDoc(doc(as('donor1'), 'donations', 'd1'), { status: 'Delivered' }));
  });

  it('assigned volunteer can advance Claimed → Picked Up', async () => {
    await assertSucceeds(updateDoc(doc(as('vol1'), 'donations', 'd2'), { status: 'Picked Up' }));
  });

  it('unassigned volunteer cannot touch the donation', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', 'vol2'), VOLUNTEER);
    });
    await assertFails(updateDoc(doc(as('vol2'), 'donations', 'd2'), { status: 'Picked Up' }));
  });
});

describe('audit logs', () => {
  it('members can append but never edit', async () => {
    await assertSucceeds(
      setDoc(doc(as('donor1'), 'audit_logs', 'log1'), { actorUserId: 'donor1', action: 'test' })
    );
    await assertFails(updateDoc(doc(as('donor1'), 'audit_logs', 'log1'), { action: 'tampered' }));
  });

  it('only super admin can read them', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'audit_logs', 'log1'), { actorUserId: 'x', action: 'test' });
    });
    await assertFails(getDocs(collection(as('pa1'), 'audit_logs')));
    await assertSucceeds(getDocs(collection(as('sa1'), 'audit_logs')));
  });

  it('forged actor is rejected', async () => {
    await assertFails(
      setDoc(doc(as('donor1'), 'audit_logs', 'log2'), { actorUserId: 'someone-else', action: 'test' })
    );
  });
});

describe('qr tokens', () => {
  const HASH = 'a'.repeat(64);

  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'qr_tokens', 't1'), {
        tokenHash: HASH, donationId: 'd1', issuedBy: 'donor1', issuedTo: 'vol1',
        expiresAt: Date.now() + 600000, usedAt: null, consumedBy: null,
      });
    });
  });

  it('a token can be consumed exactly once', async () => {
    await assertSucceeds(
      updateDoc(doc(as('vol1'), 'qr_tokens', 't1'), { usedAt: Date.now(), consumedBy: 'vol1' })
    );
    await assertFails(
      updateDoc(doc(as('vol1'), 'qr_tokens', 't1'), { usedAt: Date.now(), consumedBy: 'vol1' })
    );
  });

  it('consumption cannot change the hash or expiry', async () => {
    await assertFails(
      updateDoc(doc(as('vol1'), 'qr_tokens', 't1'), { tokenHash: 'b'.repeat(64), consumedBy: 'vol1' })
    );
  });

  it('tokens cannot be deleted', async () => {
    const { deleteDoc } = await import('firebase/firestore');
    await assertFails(deleteDoc(doc(as('sa1'), 'qr_tokens', 't1')));
  });
});

describe('system settings', () => {
  it('members read, only super admin writes', async () => {
    await assertSucceeds(setDoc(doc(as('sa1'), 'system_settings', 'global'), { emergencyMode: true }));
    await assertSucceeds(getDoc(doc(as('donor1'), 'system_settings', 'global')));
    await assertFails(setDoc(doc(as('pa1'), 'system_settings', 'global'), { emergencyMode: false }));
  });
});

describe('rbac config (live permission overrides)', () => {
  it('members can read the config', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'rbac_config', 'role_permissions'), { overrides: {} });
    });
    await assertSucceeds(getDoc(doc(as('donor1'), 'rbac_config', 'role_permissions')));
  });

  it('only super admin can write it', async () => {
    await assertFails(
      setDoc(doc(as('pa1'), 'rbac_config', 'role_permissions'), { overrides: { NGO: { granted: ['roles.manage'] } } })
    );
    await assertFails(
      setDoc(doc(as('donor1'), 'rbac_config', 'role_permissions'), { overrides: { INDIVIDUAL_DONOR: { granted: ['roles.manage'] } } })
    );
    await assertSucceeds(
      setDoc(doc(as('sa1'), 'rbac_config', 'role_permissions'), { overrides: { NGO: { granted: ['ai.insights.view'] } } })
    );
  });
});
