# AdSpark AI — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Owner-Only PII Isolation**: `/businesses/{businessId}` stores `whatsappOrPhone` and business strategy details. Only the verified owner (`existing().ownerId == request.auth.uid`) may read, list, update, or delete their document.
2. **Relational Integrity (Master Gate)**: A `/campaigns/{campaignId}` document cannot be created unless `businessId` points to an existing `/businesses/{businessId}` document owned by `request.auth.uid`.
3. **Strict Campaign State Machine**:
   - All newly created campaigns MUST start with `status == 'draft'`.
   - Content edits are allowed ONLY while `status == 'draft'`.
   - Transitions allowed: `draft -> approved`, `approved -> draft`, `approved -> published`.
   - Direct jump `draft -> published` is strictly forbidden.
   - **Terminal State Locking**: Once `status == 'published'`, no further updates are permitted (users duplicate a published campaign into a new draft instead).
4. **Temporal & Identity Integrity**: `ownerId`, `businessId`, and `createdAt` are immutable after creation; `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
5. **Verified Identity & Strict Bounds**: All writes require `request.auth.token.email_verified == true`. Every string, number, and array length is strictly bounded to match `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Anonymous client attempts `get` on `/businesses/userA`.
2. **Cross-Tenant PII Read**: Authenticated `userB` attempts `get` on `/businesses/userA` (contains `whatsappOrPhone`).
3. **Cross-Tenant Query Scraping**: Authenticated `userB` runs unfiltered `list` on `/campaigns` without `where('ownerId', '==', 'userB')`.
4. **Unverified Email Write**: User with `email_verified: false` attempts to create `/businesses/userUnverified`.
5. **Identity Spoofing on Create**: `userA` attempts to create `/businesses/biz1` with `ownerId: "userB"`.
6. **Shadow Field Injection**: `userA` creates `/businesses/userA` including ghost field `isAdmin: true`.
7. **ID Poisoning**: `userA` attempts to create `/campaigns/bad$id/with..chars` or a 200-char document ID.
8. **Orphaned Campaign Write**: `userA` attempts to create `/campaigns/camp1` referencing non-existent `businessId: "missing-biz"` or another user's `businessId`.
9. **State Shortcutting**: `userA` attempts to create `/campaigns/camp1` directly with `status: "published"` or update directly from `draft` to `published`.
10. **Terminal State Violation**: `userA` attempts to edit `title` or revert `status` on a campaign already in `status: "published"`.
11. **Value & Array Poisoning**: `userA` attempts to update `hashtags` with 50 items (max 30) or `title` with a 5,000-character string (max 140).
12. **Client Timestamp Forgery / Immutability Breach**: `userA` attempts to set `createdAt` to a backdated client timestamp or mutate `ownerId`/`businessId` during an update.
