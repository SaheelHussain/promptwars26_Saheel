# FORK Career OS — Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership & Email Verification**: Every user document (`/users/{userId}`) and workspace document (`/users/{userId}/workspaces/{workspaceId}`) can only be read or written by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. **No Blanket List Scraping**: `allow list` is disabled (`if false`) on `/users` and restricted to `isOwner(userId)` on `/users/{userId}/workspaces`.
3. **Strict Keys & No Ghost Fields**: Document creation requires `hasAll` and `hasOnly` allowlists; updates require `affectedKeys().hasOnly(...)` plus `isValidUser` / `isValidWorkspace`.
4. **Immutable Ownership & Temporal Integrity**: `uid` / `ownerId` and `createdAt` cannot change after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Bounded Types & Enumerations**: `stage`, `targetRole`, `scopeMode`, `weeklyHours` (1..40), arrays (`<= 60` items), and strings (`<= maxLength`) are strictly bounded.

## 2. Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated `get` on `/users/userA/workspaces/main` -> DENIED.
2. Authenticated `userB` attempting `get` on `/users/userA/workspaces/main` -> DENIED.
3. Authenticated `userA` with `email_verified: false` attempting `create` on `/users/userA` -> DENIED.
4. `userA` attempting `create` on `/users/userA` with spoofed `uid: "userB"` -> DENIED.
5. `userA` attempting `create` on `/users/userA` with ghost field `isAdmin: true` -> DENIED.
6. `userA` attempting `create` on `/users/userA/workspaces/main` with oversized document ID (>128 chars) or invalid characters -> DENIED.
7. `userA` attempting `create` on `/users/userA/workspaces/main` with invalid `targetRole: "ceo"` -> DENIED.
8. `userA` attempting `create` on `/users/userA/workspaces/main` with `weeklyHours: 999` -> DENIED.
9. `userA` attempting `create` on `/users/userA/workspaces/main` with client-forged `createdAt` != `request.time` -> DENIED.
10. `userA` attempting `update` on `/users/userA/workspaces/main` mutating immutable `ownerId` or `createdAt` -> DENIED.
11. `userA` attempting `update` on `/users/userA/workspaces/main` with a >120 char `displayName` or `completedActivityIds` list >60 items -> DENIED.
12. `userA` attempting `list` on `/users` collection -> DENIED.
