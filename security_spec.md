# KisanMitra AI — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict PII & Tenant Isolation**: Every farmer profile (`/farmers/{userId}`) and all subcollections (`cropRecords`, `farmNotes`, `produceListings`) are readable and writable strictly by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **Master Gate Relational Integrity**: No `cropRecord`, `farmNote`, or `produceListing` may be created or modified unless the parent `/farmers/{userId}` document exists.
3. **Immutable Identity & Temporal Integrity**: `ownerId` and `createdAt` can never be mutated after creation. All `createdAt` (on create) and `updatedAt` (on create and update) timestamps must equal `request.time`.
4. **Terminal State Locking**: Once a `CropRecord` has `status == 'harvested'` or a `ProduceListing` has `status == 'sold'`, no further mutations are permitted.
5. **Bounded Payloads & Strict Keys**: Every string has explicit `.size()` limits, `crops` array is capped at `<= 10` string entries, document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars), and shadow fields are blocked via `hasAll` / `hasOnly` / `affectedKeys().hasOnly()`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: `GET /farmers/userA` with `auth = null`.
2. **Cross-Tenant PII Read**: `GET /farmers/userA` authenticated as `userB`.
3. **Unverified Email Write**: `CREATE /farmers/userA` with `email_verified: false`.
4. **Identity Spoofing**: `CREATE /farmers/userA` with `ownerId: "userB"`.
5. **Shadow / Ghost Field Injection**: `CREATE /farmers/userA` including extra key `"isAdmin": true`.
6. **ID Poisoning**: `CREATE /farmers/userA/cropRecords/<200-char-invalid-id$!>` with disallowed characters/length.
7. **Orphaned Subcollection Write**: `CREATE /farmers/userA/cropRecords/rec1` before `/farmers/userA` exists.
8. **Unbounded Array / Resource Exhaustion**: `CREATE /farmers/userA` with `crops` array containing 25 items or non-string element `[123]`.
9. **Client Timestamp Forgery**: `CREATE /farmers/userA/farmNotes/note1` with `createdAt` set to a past timestamp instead of `request.time`.
10. **Immutable Field Mutation**: `UPDATE /farmers/userA/cropRecords/rec1` modifying `createdAt` or `ownerId`.
11. **Terminal State Bypass**: `UPDATE /farmers/userA/cropRecords/rec1` changing `stage` after `existing().status == 'harvested'`.
12. **Value Poisoning on Allowed Key**: `UPDATE /farmers/userA/produceListings/list1` changing `quantityQuintals` to `-500` or string `"lots"`.
