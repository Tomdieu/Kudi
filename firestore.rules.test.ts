/**
 * Security Rule Verification Harness for Kova Expense Tracker.
 * Documents the Dirty Dozen adversarial payloads and expected PERMISSION_DENIED outcomes.
 */

export const DIRTY_DOZEN_CASES = [
  {
    name: '1. Cross-user transaction read',
    actor: { uid: 'userA', email_verified: true },
    path: '/users/userB/transactions/tx_01',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Cross-user transaction list',
    actor: { uid: 'userA', email_verified: true },
    path: '/users/userB/transactions',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Owner spoofing on transaction create',
    actor: { uid: 'userA', email_verified: true },
    path: '/users/userA/transactions/tx_01',
    operation: 'create',
    payload: { ownerId: 'userB', type: 'expense', amount: 25, title: 'Coffee' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow field injection',
    actor: { uid: 'userA', email_verified: true },
    path: '/users/userA/transactions/tx_02',
    operation: 'create',
    payload: { ownerId: 'userA', isAdmin: true, amount: 10 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Unverified email write',
    actor: { uid: 'userA', email_verified: false },
    path: '/users/userA/budgets/budget_food',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Negative transaction amount',
    actor: { uid: 'userA', email_verified: true },
    path: '/users/userA/transactions/tx_03',
    operation: 'create',
    payload: { ownerId: 'userA', type: 'expense', amount: -42 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Oversized title string (>80 chars)',
    actor: { uid: 'userA', email_verified: true },
    path: '/users/userA/transactions/tx_04',
    operation: 'create',
    payload: { title: 'x'.repeat(500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Path ID poisoning',
    actor: { uid: 'userA', email_verified: true },
    path: '/users/userA/transactions/bad id with spaces!',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Forged createdAt timestamp',
    actor: { uid: 'userA', email_verified: true },
    path: '/users/userA/transactions/tx_05',
    operation: 'create',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Immutable ownerId mutation on update',
    actor: { uid: 'userA', email_verified: true },
    path: '/users/userA/transactions/tx_06',
    operation: 'update',
    payload: { ownerId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Disallowed category enum value',
    actor: { uid: 'userA', email_verified: true },
    path: '/users/userA/budgets/budget_invalid',
    operation: 'create',
    payload: { category: 'invalid_category' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Root collection bypass write',
    actor: { uid: 'userA', email_verified: true },
    path: '/transactions/tx_root',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
] as const;
