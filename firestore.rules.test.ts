/**
 * Security test specification for Firestore rules ("Dirty Dozen" adversarial vectors).
 * Verifies payload bounds and invariant guarantees against firestore.rules.
 */
export interface DirtyPayloadCase {
  id: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedOutcome: 'PERMISSION_DENIED';
  reason: string;
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyPayloadCase[] = [
  {
    id: 'DD-01-cross-user-read',
    targetPath: '/users/victim_uid',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'isOwner(userId) rejects reads where request.auth.uid != userId',
  },
  {
    id: 'DD-02-root-list-enumeration',
    targetPath: '/users',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'allow list: if false prevents user enumeration',
  },
  {
    id: 'DD-03-spoofed-uid-create',
    targetPath: '/users/attacker_uid',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'isValidUserProfile enforces data.uid == userId',
    payload: { uid: 'victim_uid', displayName: 'Spoofer' },
  },
  {
    id: 'DD-04-shadow-field-injection',
    targetPath: '/users/attacker_uid',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'hasOnly blocks unauthorized ghost fields like isAdmin',
    payload: { uid: 'attacker_uid', isAdmin: true },
  },
  {
    id: 'DD-05-forged-timestamp',
    targetPath: '/users/attacker_uid',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'createdAt == request.time rejects client-supplied dates',
    payload: { uid: 'attacker_uid', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 'DD-06-orphan-progress-without-parent',
    targetPath: '/users/new_uid/progress/puz_1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'Master Gate exists(/users/{userId}) blocks orphan writes',
  },
  {
    id: 'DD-07-immutable-created-at-mutation',
    targetPath: '/users/attacker_uid',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'affectedKeys().hasOnly excludes createdAt and uid',
  },
  {
    id: 'DD-08-invalid-id-poisoning',
    targetPath: '/users/attacker_uid/progress/' + 'a'.repeat(200),
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'isValidId enforces <= 128 chars and ^[a-zA-Z0-9_-]+$',
  },
  {
    id: 'DD-09-pgn-oversize-payload',
    targetPath: '/users/attacker_uid/analyzedGames/g1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'data.pgn.size() <= 16000 rejects oversized strings',
  },
  {
    id: 'DD-10-unbounded-moves-array',
    targetPath: '/users/attacker_uid/analyzedGames/g2',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'data.moves.size() <= 300 enforces strict array bound',
  },
  {
    id: 'DD-11-unverified-email-write',
    targetPath: '/users/attacker_uid',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'isSignedIn() mandates email_verified == true',
  },
  {
    id: 'DD-12-cross-user-list-analyzed-games',
    targetPath: '/users/victim_uid/analyzedGames',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'allow list requires request.auth.uid == userId && resource.data.uid == request.auth.uid',
  },
];
