#!/usr/bin/env node
/**
 * Securely provision a Super Admin (or any role) from a trusted backend.
 *
 * Runs with the Firebase Admin SDK using a service account - it bypasses
 * Firestore rules, so it must only ever run from an operator's machine or CI,
 * never from the web app.
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=./service-account.json \
 *   node scripts/provision-super-admin.mjs <user-uid> [ROLE_CODE]
 *
 * Requires: npm i firebase-admin
 */
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const VALID_ROLES = [
  'SUPER_ADMIN', 'PLATFORM_ADMIN', 'INDIVIDUAL_DONOR',
  'ORGANIZATION_DONOR', 'NGO', 'VOLUNTEER', 'GUEST',
];

const [uid, roleCode = 'SUPER_ADMIN'] = process.argv.slice(2);

if (!uid) {
  console.error('Usage: node scripts/provision-super-admin.mjs <user-uid> [ROLE_CODE]');
  process.exit(1);
}
if (!VALID_ROLES.includes(roleCode)) {
  console.error(`Invalid role "${roleCode}". One of: ${VALID_ROLES.join(', ')}`);
  process.exit(1);
}

const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!credPath) {
  console.error('Set GOOGLE_APPLICATION_CREDENTIALS to a service account JSON file.');
  process.exit(1);
}

const serviceAccount = JSON.parse(readFileSync(credPath, 'utf8'));
initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

const ref = db.collection('users').doc(uid);
const snap = await ref.get();
if (!snap.exists) {
  console.error(`No user document users/${uid}`);
  process.exit(1);
}

await ref.update({ rbacRoleCode: roleCode, accountStatus: 'active' });
await db.collection('audit_logs').add({
  actorUserId: 'provisioning-script',
  action: 'user.role_changed',
  resourceType: 'user',
  resourceId: uid,
  metadata: { to: roleCode, via: 'admin-sdk' },
  timestamp: FieldValue.serverTimestamp(),
});

console.log(`✔ users/${uid} → ${roleCode}`);
