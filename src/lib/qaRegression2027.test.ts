import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  calculateFriendBalance, calculateGroupBalance, calculateSpendingSummary,
  clearFriendData, createExpense, createFriend, createGroup, dedupeFriendsByNumber,
  deleteExpense, listExpenses, listFriends, recordRepayment, resetDB,
} from './db';
import { canonicalStringify, mergeAppData, type StoredDoc } from '../services/sync/conflictResolver';
import { buildFinancialSummary } from './export/financialSummary';
import type { ExportSourceData } from './export/exportTypes';
import { clearSyncQueue } from '../services/sync/syncQueue';

function stubStorage() {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
    clear: () => store.clear(),
  };
  vi.stubGlobal('sessionStorage', storage);
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('window', { dispatchEvent: () => true, localStorage: storage });
  return store;
}

beforeEach(() => {
  stubStorage();
  resetDB();
  clearSyncQueue();
});

describe('2027-01 QA: sync needsPush key order', () => {
  it('canonicalStringify ignores object key order', () => {
    expect(canonicalStringify({ id: '1', name: 'A', owner_id: 'o' }))
      .toBe(canonicalStringify({ owner_id: 'o', id: '1', name: 'A' }));
  });

  it('merge of identical docs with reordered keys does not need a push', () => {
    const base = {
      rev: 1, updated_at: '2027-01-01T00:00:00.000Z',
      profile: { id: 'u1', full_name: 'You' },
      preferences: { user_id: 'u1', currency_code: 'INR' },
      friends: [{ id: 'f1', name: 'Arun', owner_id: 'u1', updated_at: '2027-01-01T00:00:00.000Z' }],
      groups: [], groupMembers: [], expenses: [], expenseParticipants: [],
      expenseItems: [], expenseItemAssignments: [], expenseAdjustments: [],
      repayments: [], attachments: [], deleted: [],
    } as unknown as StoredDoc;
    // Simulate Postgres jsonb key reordering on the cloud copy.
    const cloud = JSON.parse(JSON.stringify(base)) as StoredDoc;
    cloud.friends = [{ owner_id: 'u1', updated_at: '2027-01-01T00:00:00.000Z', id: 'f1', name: 'Arun' }];
    cloud.profile = { full_name: 'You', id: 'u1' };
    expect(mergeAppData(base, cloud).needsPush).toBe(false);
  });
});

describe('2027-01 QA: over-repayment credit', () => {
  it('shows credit as owed back after the expense is deleted, and caps new repayments', () => {
    const friend = createFriend({ name: 'Arun' });
    const expense = createExpense({
      title: 'Dinner', category: 'Food', total_amount: 500, owner_share: 0,
      expense_date: '2026-12-01',
      participants: [{ friend_id: friend.id, share_amount: 500 }],
    });
    recordRepayment({ friend_id: friend.id, amount: 500, expense_id: expense.id });
    deleteExpense(expense.id);
    const balance = calculateFriendBalance(friend.id);
    expect(balance.netBalance).toBe(-500);
    expect(balance.iOweThem).toBe(500);
    expect(balance.theyOweMe).toBe(0);

    const next = createExpense({
      title: 'Lunch', category: 'Food', total_amount: 500, owner_share: 0,
      expense_date: '2026-12-02',
      participants: [{ friend_id: friend.id, share_amount: 500 }],
    });
    // Credit covers the new expense; a further repayment must be rejected.
    expect(calculateFriendBalance(friend.id).netBalance).toBe(0);
    expect(() => recordRepayment({ friend_id: friend.id, amount: 500, expense_id: next.id }))
      .toThrow(/exceed/);
  });
});

describe('2027-01 QA: group balance scope', () => {
  it('ignores non-group debts of members', () => {
    const friend = createFriend({ name: 'Arun' });
    const group = createGroup({ name: 'Trip', memberIds: [friend.id] });
    createExpense({
      title: 'Cab', category: 'Travel', total_amount: 500, owner_share: 0,
      expense_date: '2026-12-01',
      participants: [{ friend_id: friend.id, share_amount: 500 }],
    });
    expect(calculateGroupBalance(group.id)).toBe(0);
    createExpense({
      title: 'Hotel', category: 'Travel', total_amount: 1000, owner_share: 500,
      expense_date: '2026-12-02', group_id: group.id,
      participants: [{ friend_id: friend.id, share_amount: 500 }],
    });
    expect(calculateGroupBalance(group.id)).toBe(500);
  });
});

describe('2027-01 QA: net personal spending is payer-independent', () => {
  it('reports the owner share whether owner or friend paid', () => {
    const friend = createFriend({ name: 'Arun' });
    createExpense({
      title: 'Dinner', category: 'Food', total_amount: 1000, owner_share: 500,
      expense_date: '2026-12-01', payer_type: 'friend', payer_friend_id: friend.id,
      participants: [{ friend_id: friend.id, share_amount: 500 }],
      payment_contributions: [{ payer_id: friend.id, amount: 1000 }],
    });
    const summary = calculateSpendingSummary('2026-12-01', '2026-12-31');
    expect(summary.myActualSpending).toBe(500);
    expect(summary.netPersonalSpending).toBe(500);
  });
});

describe('2027-01 QA: dedupe repoints contributions', () => {
  it('survivor keeps credit for money the duplicate paid', () => {
    const survivor = createFriend({ name: 'Arun', phone: '98765 43210', whatsapp_number: '98765 43210' });
    const loser = createFriend({ name: 'Arun K', phone: '+91 98765 43210', whatsapp_number: '+91 98765 43210' });
    // Survivor has more participant history, so it wins the dedupe.
    for (const day of ['01', '02', '03']) {
      createExpense({
        title: 'Tea', category: 'Food', total_amount: 100, owner_share: 50,
        expense_date: `2026-12-${day}`,
        participants: [{ friend_id: survivor.id, share_amount: 50 }],
      });
    }
    createExpense({
      title: 'Dinner', category: 'Food', total_amount: 1000, owner_share: 400,
      expense_date: '2026-12-02', payer_type: 'friend', payer_friend_id: loser.id,
      participants: [{ friend_id: loser.id, share_amount: 600 }],
      payment_contributions: [{ payer_id: loser.id, amount: 1000 }],
    });
    const removed = dedupeFriendsByNumber();
    expect(removed).toContain(loser.id);
    expect(listFriends().map((f) => f.id)).toContain(survivor.id);
    // Owner owes survivor 400 for dinner; survivor owes 150 for three teas.
    const balance = calculateFriendBalance(survivor.id);
    expect(balance.iOweThem).toBe(400);
    expect(balance.theyOweMe).toBe(150);
  });
});

describe('2027-01 QA: clear history includes payer-only expenses', () => {
  it('does not resurrect a balance after clearing', () => {
    const friend = createFriend({ name: 'Arun' });
    createExpense({
      title: 'Tickets', category: 'Travel', total_amount: 1000, owner_share: 1000,
      expense_date: '2026-12-01', payer_type: 'friend', payer_friend_id: friend.id,
      participants: [],
      payment_contributions: [{ payer_id: friend.id, amount: 1000 }],
    });
    recordRepayment({ friend_id: friend.id, amount: 1000, direction: 'to_friend' });
    clearFriendData(friend.id);
    expect(listExpenses()).toHaveLength(0);
    expect(calculateFriendBalance(friend.id).netBalance).toBe(0);
  });
});

describe('2027-01 QA: export summary excludes archived friends', () => {
  it('summary totals foot with the friend rows', () => {
    const source = {
      friends: [
        { id: 'f1', name: 'Active', is_archived: false },
        { id: 'f2', name: 'Archived', is_archived: true },
      ],
      expenses: [{
        id: 'e1', title: 'Dinner', category: 'Food', total_amount: 500, owner_share: 0,
        recoverable_amount: 500, expense_date: '2026-12-01', currency: 'INR',
        payment_contributions: [{ id: 'p1', payer_id: 'owner', amount: 500 }],
      }, {
        id: 'e2', title: 'Cab', category: 'Travel', total_amount: 300, owner_share: 0,
        recoverable_amount: 300, expense_date: '2026-12-01', currency: 'INR',
        payment_contributions: [{ id: 'p2', payer_id: 'owner', amount: 300 }],
      }],
      expenseParticipants: [
        { id: 'x1', expense_id: 'e1', friend_id: 'f1', share_amount: 500, paid_amount: 0, pending_amount: 500 },
        { id: 'x2', expense_id: 'e2', friend_id: 'f2', share_amount: 300, paid_amount: 0, pending_amount: 300 },
      ],
      repayments: [], groups: [],
      preferences: { currency_code: 'INR' },
    } as unknown as ExportSourceData;
    const summary = buildFinancialSummary(source, { from: '2026-12-01', to: '2026-12-31' });
    expect(summary.friendsOweMe).toBe(500);
  });
});

import { resolveRuntimeCacheForUser } from './cloudData';

describe('2027-01 QA: runtime cache owner-binding', () => {
  it('quarantines a foreign account cache and restores it for its owner', () => {
    const docA = JSON.stringify({ profile: { id: 'user-a' }, friends: [{ id: 'f1' }] });
    localStorage.setItem('tab_db_session_v2', docA);
    // Account B signs in on the same device: A's cache must not be adopted.
    expect(resolveRuntimeCacheForUser('user-b')).toBeNull();
    expect(localStorage.getItem('tab_db_session_v2')).toBeNull();
    // A signs back in: quarantined cache is restored.
    expect(resolveRuntimeCacheForUser('user-a')).toBe(docA);
    expect(localStorage.getItem('tab_db_session_v2')).toBe(docA);
    // Same owner: untouched.
    expect(resolveRuntimeCacheForUser('user-a')).toBe(docA);
  });
});
