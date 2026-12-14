# Security Specification — Kova Expense Tracker

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document in `/users/{userId}` and its subcollections (`transactions`, `budgets`, `goals`) belongs exclusively to `userId`. No authenticated user may read, list, create, update, or delete another user's financial records.
2. **Email Verification Gate**: All authenticated writes require `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Immutable Ownership & Creation Timestamps**: `ownerId` and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Strict Payload Shape**: Every create enforces `keys().hasAll(...)` and `keys().hasOnly(...)`; every update enforces `isValid[Entity](incoming())` plus action-specific `affectedKeys().hasOnly(...)`.
5. **Path Variable Hardening**: All document IDs (`userId`, `transactionId`, `budgetId`, `goalId`) must pass `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, length <= 128).
6. **Numeric & String Bounds**: Amounts must be numbers strictly within `(0, 10000000]` (or `[0, 10000000]` for `currentAmount` / `monthlyIncomeTarget`); all strings are length-bounded and pattern-checked where applicable.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Cross-User Read**: User A attempts `get(/users/userB/transactions/tx1)` -> Denied (`!isOwner(userId)`).
2. **Cross-User List**: User A attempts `list(/users/userB/transactions)` -> Denied (`!isOwner(userId)`).
3. **Owner Spoofing on Create**: User A writes to `/users/userA/transactions/tx1` with `ownerId: "userB"` -> Denied (`ownerId != request.auth.uid`).
4. **Shadow Field Injection**: User A creates a transaction with extra field `isAdmin: true` -> Denied (`keys().hasOnly(...)` rejects shadow fields).
5. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create a budget -> Denied.
6. **Negative / Zero Transaction Amount**: User A creates a transaction with `amount: -50` or `amount: 0` -> Denied.
7. **Resource Exhaustion / 1MB String**: User A creates a transaction with a 5,000-character `title` -> Denied (`title.size() <= 80`).
8. **ID Poisoning**: User A creates a transaction with doc ID containing `/` or spaces or >128 chars -> Denied (`isValidId`).
9. **Client Timestamp Forgery**: User A creates a transaction with `createdAt: Timestamp(2020-01-01)` -> Denied (`createdAt != request.time`).
10. **Immutable Field Mutation**: User A updates an existing transaction to alter `createdAt` or `ownerId` -> Denied (`affectedKeys().hasOnly(...)` + immutability check).
11. **Invalid Category Enum**: User A updates a budget category to `"crypto_gambling"` -> Denied (`!(category in allowed)`).
12. **Blanket Query / Orphaned Root Write**: User A attempts to write to `/transactions/tx1` outside `/users/{userId}` -> Denied by global catch-all deny rule.
