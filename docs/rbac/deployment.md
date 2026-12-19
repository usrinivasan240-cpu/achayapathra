# Achayapathra RBAC – Deployment & Rollback

## What changed

### New files (RBAC)
- `src/lib/rbac/permissions.ts` – permission catalog
- `src/lib/rbac/roles.ts` – roles, mappings, `can()`, role resolution, assignment rules
- `src/lib/rbac/navigation.ts` – permission-driven nav + route→permission map
- `src/lib/rbac/index.ts`
- `src/contexts/rbac-context.tsx` – `RbacProvider`, `useRbac()`, `useCan()`
- `src/components/auth/permission-guard.tsx`
- `src/components/auth/access-denied.tsx`
- `src/components/qr/secure-token-verifier.tsx`
- `src/lib/audit.ts` – audit logging
- `src/lib/donation-workflow.ts` – donation state machine
- `src/lib/qr-tokens.ts` + `src/services/qr-token-service.ts` – single-use QR tokens
- `src/app/master-control/**` – Super Admin control centre (11 routes)
- `scripts/provision-super-admin.mjs` – secure backend provisioning
- `src/lib/rbac/__tests__`, `src/lib/__tests__` – 40 automated tests

### Modified files
- `src/app/layout.tsx` – `RbacProvider` + central route guard (permission + suspension)
- `src/components/layout/sidebar-nav.tsx` – permission-driven navigation + Master Control section
- `src/components/layout/bottom-nav.tsx` – permission-driven mobile nav
- `src/hooks/useAdmin.ts` – now backed by RBAC
- `src/app/signup/page.tsx` – 4 self-registrable identities, `rbacRoleCode` persisted
- `src/app/qr-verification/page.tsx` – secure token verifier mounted
- `src/lib/types.ts` – RBAC fields on `UserProfile`
- `firestore.rules` – full rewrite (role-based server-side enforcement)
- `package.json` – `test` script, vitest dev dependency

### Database
No destructive migration. Optional new collections (created on first write):
`audit_logs`, `qr_tokens`, `organizations`, `organization_members`,
`donor_profiles`, `ngo_profiles`, `volunteer_profiles`, `user_sessions`.
Existing `users` docs gain optional fields: `rbacRoleCode`, `accountStatus`,
`verificationStatus`, `organizationId`, `organizationName`.

## Deploy checklist

1. `npm run test` → 40 passing
2. `npx tsc --noEmit` → clean
3. `npm run build` → clean
4. Deploy Firestore rules:
   ```
   firebase deploy --only firestore:rules --project <project>
   ```
   (Deploy rules **before** the app so privilege fields are locked first.)
5. Deploy the web app (Vercel: push to `main`).
6. Provision a Super Admin (backend-only):
   ```
   npm i firebase-admin
   GOOGLE_APPLICATION_CREDENTIALS=./service-account.json \
     node scripts/provision-super-admin.mjs <user-uid> SUPER_ADMIN
   ```
7. Verify with 7 identities (see permission matrix).

## Rollback

- App: `git revert <rbac-commit>` and redeploy (all modules remain, RBAC layer is additive).
- Rules: previous rules are in git history – `git checkout <prev-commit> -- firestore.rules` then redeploy rules.
- Data: new fields are additive/optional; old code ignores them. No data deletion required.

## Remaining limitations

- Firestore rules are hand-reviewed but not emulator-tested in this environment (Firebase emulator not installed).
- The Super Admin email bootstrap is code-controlled; migrate to Firebase custom claims for stronger guarantees.
- Organisation multi-member flows exist in schema/rules but the UI uses one login per organisation.
- QR secure-token issuance UI is partial: verification is wired in; token generation is available via `createQrToken()` service.
- Government/corporate dashboards map to Platform Admin / Organisation Donor identities respectively.
