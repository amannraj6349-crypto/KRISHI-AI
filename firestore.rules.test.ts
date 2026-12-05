/**
 * Reference Firestore Rules Security Test Suite (Phase 0 TDD)
 * Designed for execution against the Firebase Emulator with @firebase/rules-unit-testing.
 * Verifies all 12 "Dirty Dozen" adversarial payloads return PERMISSION_DENIED.
 */

export const DIRTY_DOZEN_SECURITY_CASES = [
  { id: 1, name: 'Unauthenticated profile read', path: '/farmers/userA', op: 'get', auth: null, expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-tenant PII read', path: '/farmers/userA', op: 'get', auth: { uid: 'userB', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified email write', path: '/farmers/userA', op: 'create', auth: { uid: 'userA', email_verified: false }, expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Owner identity spoofing', path: '/farmers/userA', op: 'create', payload: { ownerId: 'userB' }, expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow field injection (isAdmin)', path: '/farmers/userA', op: 'create', payload: { isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Document ID poisoning', path: '/farmers/userA/cropRecords/bad$id', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Orphaned crop record without farmer parent', path: '/farmers/userA/cropRecords/rec1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Unbounded crops array (>10 items)', path: '/farmers/userA', op: 'create', payload: { crops: new Array(15).fill('Wheat') }, expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Forged createdAt timestamp', path: '/farmers/userA/farmNotes/note1', op: 'create', payload: { createdAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Immutable createdAt mutation on update', path: '/farmers/userA/cropRecords/rec1', op: 'update', payload: { createdAt: '2025-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Mutation after terminal harvested status', path: '/farmers/userA/cropRecords/rec1', op: 'update', existingStatus: 'harvested', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Value poisoning with negative quantityQuintals', path: '/farmers/userA/produceListings/list1', op: 'update', payload: { quantityQuintals: -50 }, expected: 'PERMISSION_DENIED' },
];
