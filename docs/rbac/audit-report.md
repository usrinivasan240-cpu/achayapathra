# Achayapathra RBAC – Architecture Audit (Phase 1)

Date: 2026-12-20 · Auditor: automated code inspection

## 1. Current stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend | Next.js 14.2 (App Router), React 18, TypeScript | `src/app`, 39 routes |
| UI kit | Tailwind + Radix (shadcn-style) | `src/components/ui` |
| Auth | Firebase Auth (email/password) | client-side SDK, `useUser()` hook |
| Database | Firestore (client SDK) | `firestore.rules` is the only server-side enforcement |
| AI | Genkit flows | `src/ai/flows` |
| Mobile | Flutter app (`lib/`) | separate APK track |
| Hosting | Vercel (web), GitHub Actions (APK) | |

## 2. Existing roles and access checks

- Legacy user `role` field on `users/{uid}`: `donor | receiver | volunteer | ngo | admin | corporate | government`.
- `useAdmin()` – admin if email is `usrinivasan240@gmail.com` **or** a doc exists in `roles_admin/{uid}`.
- Sidebar (`sidebar-nav.tsx`) – renders items using `profile.role === ...` checks. Pure UI gating.
- `admin/page.tsx` – legacy admin panel driven by mock data.

## 3. Existing security posture (before)

| Issue | Severity |
|---|---|
| `users/{uid}` update allowed by owner – including the `role` field → self-promotion to admin | **Critical** |
| Donations writable by any authenticated user (any status value) | High |
| Hardcoded super-admin email in both client hook and rules | Medium |
| No audit trail | Medium |
| No workflow validation on donation status | High |
| `roles_admin` read-only, but client hook is the only consumer | Low |

## 4. Existing workflows

- Donations: `Pending → Available → Claimed → Picked Up → Delivered` plus `Expired / Redirected / Biogas / Fertilizer` (legacy statuses).
- QR verification: certificate codes checked against mock data; no token security.
- Volunteer pickup/delivery handled on `/tracking`.

## 5. Migration plan (applied)

1. Keep the legacy `role` field (existing code depends on it); add `rbacRoleCode`, `accountStatus`, `verificationStatus` alongside.
2. Resolve effective role centrally (`resolveRole()`), mapping legacy values; Super Admin email bootstrap retained (documented, replaceable by custom claims).
3. Lock privilege fields in rules; enforce workflow/ownership rules for donations.
4. Drive navigation from a permission catalog; keep every existing page and module.
5. Add the Master Control Centre for Super Admin management.

## 6. Compatibility notes

- No existing collection is deleted; `roles_admin` keeps working (read-only).
- Old documents without `rbacRoleCode` resolve through the legacy map.
- No production data is reset or overwritten.
