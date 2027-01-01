import { beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizePhoneToE164 } from './phone';
import { buildWhatsAppChatUrl } from './share';
import { shiftIsoMonths } from './expenseDraft';
import {
  archiveFriend, calculateFriendBalance, createExpense, createFriend, createGroup, deleteExpense,
  friendLedger, getExpenseParticipants, getGroupMembers, getStorageSummary, invalidateCache, listAllRepayments,
  listFriends, recordRepayment, resetDB,
} from './db';
import {
  clearSyncQueue, enqueueChange, listQueueItems, markQueueSyncing, markQueueSynced,
} from '../services/sync/syncQueue';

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

let store: Map<string, string>;
beforeEach(() => {
  store = stubStorage();
  resetDB();
  clearSyncQueue();
});

describe('H5/M9 phone normalization and WhatsApp links', () => {
  it('adds the country code for manually added friends', () => {
    expect(buildWhatsAppChatUrl('hi', '98765 43210')).toContain('https://wa.me/919876543210');
    expect(buildWhatsAppChatUrl('hi', '09876543210')).toContain('https://wa.me/919876543210');
    expect(buildWhatsAppChatUrl('hi', '+91 98765 43210')).toContain('https://wa.me/919876543210');
  });

  it('falls back to the contact picker for unusable numbers', () => {
    expect(buildWhatsAppChatUrl('hi', '123')).toContain('https://wa.me/?text=');
    expect(buildWhatsAppChatUrl('hi')).toContain('https://wa.me/?text=');
  });

  it('rejects trunk-prefixed numbers with a missing digit', () => {
    expect(normalizePhoneToE164('0987654321')).toBeUndefined();
    expect(normalizePhoneToE164('+91 09876543210')).toBeUndefined();
  });

  it('stores whatsapp_e164 when a friend is added by hand', () => {
    const friend = createFriend({ name: 'Arun', phone: '98765 43210', whatsapp_number: '98765 43210' });
    expect(friend.whatsapp_e164).toBe('+919876543210');
  });
});

describe('L4 month arithmetic', () => {
  it('clamps to the last day of shorter months', () => {
    expect(shiftIsoMonths('2026-05-31', -3)).toBe('2026-02-28');
    expect(shiftIsoMonths('2024-05-31', -3)).toBe('2024-02-29');
    expect(shiftIsoMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(shiftIsoMonths('2026-12-15', -3)).toBe('2026-09-15');
  });
});

describe('M11 sync queue', () => {
  it('keeps changes enqueued while a push was in flight', () => {
    enqueueChange('friend', 'friend-1', 'CREATE');
    markQueueSyncing();
    enqueueChange('expense', 'expense-1', 'CREATE');
    markQueueSynced();
    const remaining = listQueueItems();
    expect(remaining).toHaveLength(1);
    expect(remaining[0]).toMatchObject({ entityId: 'expense-1', status: 'PENDING' });
  });
});

describe('M1/M2 deleteExpense', () => {
  it('unlinks repayments with a bumped timestamp and queued update', () => {
    const friend = createFriend({ name: 'Arun' });
    const expense = createExpense({
      title: 'Dinner', category: 'Food', total_amount: 300, owner_share: 0,
      expense_date: '2026-08-10',
      participants: [{ friend_id: friend.id, share_amount: 300 }],
    });
    const repayment = recordRepayment({ friend_id: friend.id, amount: 100, expense_id: expense.id });
    clearSyncQueue();
    deleteExpense(expense.id);
    const [kept] = listAllRepayments();
    expect(kept.id).toBe(repayment.id);
    expect(kept.expense_id).toBeUndefined();
    expect(kept.updated_at >= repayment.updated_at).toBe(true);
    expect(listQueueItems()).toContainEqual(
      expect.objectContaining({ entityType: 'repayment', entityId: repayment.id, operation: 'UPDATE' }),
    );
    expect(getStorageSummary().receiptCount).toBe(0);
  });
});

describe('H10 archived group members', () => {
  it('excludes archived friends from group expense presets', () => {
    const active = createFriend({ name: 'Active' });
    const archived = createFriend({ name: 'Archived' });
    const group = createGroup({ name: 'Trip', memberIds: [active.id, archived.id] });
    archiveFriend(archived.id);
    expect(getGroupMembers(group.id).map((f) => f.id)).toEqual([active.id]);
  });
});

describe('L12 stored document without sections', () => {
  it('loads instead of throwing when profile/sections are missing', () => {
    store.set('tab_db_session_v2', JSON.stringify({ rev: 3 }));
    invalidateCache();
    expect(listFriends()).toEqual([]);
  });
});

describe('N1/N2/H4 contribution allocation', () => {
  it('allocates a purchase-time contribution exactly once', () => {
    const friend = createFriend({ name: 'Arun' });
    // Total 1000, shares 500/500, friend paid 600, owner paid 400.
    // Friend overpaid own share by 100, so owner owes friend 100 (not 500).
    createExpense({
      title: 'Dinner', category: 'Food', total_amount: 1000, owner_share: 500,
      expense_date: '2026-08-10', payer_type: 'shared',
      participants: [{ friend_id: friend.id, share_amount: 500 }],
      payment_contributions: [
        { payer_id: 'owner', amount: 400 },
        { payer_id: friend.id, amount: 600 },
      ],
    });
    const balance = calculateFriendBalance(friend.id);
    expect(balance.theyOweMe).toBe(0);
    expect(balance.iOweThem).toBe(100);
    expect(balance.netBalance).toBe(-100);
    const ledger = friendLedger(friend.id);
    expect(ledger).toHaveLength(1);
    expect(ledger[0].runningBalance).toBe(-100);
  });

  it('includes a paying friend who is not a participant', () => {
    const payer = createFriend({ name: 'Payer' });
    const eater = createFriend({ name: 'Eater' });
    createExpense({
      title: 'Lunch', category: 'Food', total_amount: 600, owner_share: 300,
      expense_date: '2026-08-10', payer_type: 'friend', payer_friend_id: payer.id,
      participants: [{ friend_id: eater.id, share_amount: 300 }],
      payment_contributions: [{ payer_id: payer.id, amount: 600 }],
    });
    expect(calculateFriendBalance(payer.id).iOweThem).toBe(300);
    expect(calculateFriendBalance(eater.id).theyOweMe).toBe(0);
  });

  it('settles a participant who repays the net amount after contributing', () => {
    const friend = createFriend({ name: 'Arun' });
    const expense = createExpense({
      title: 'Dinner', category: 'Food', total_amount: 1000, owner_share: 0,
      expense_date: '2026-08-10', payer_type: 'shared',
      participants: [{ friend_id: friend.id, share_amount: 1000 }],
      payment_contributions: [
        { payer_id: 'owner', amount: 600 },
        { payer_id: friend.id, amount: 400 },
      ],
    });
    const [participant] = getExpenseParticipants(expense.id);
    expect(participant.pending_amount).toBe(600);
    recordRepayment({ friend_id: friend.id, amount: 600, expense_id: expense.id });
    const [after] = getExpenseParticipants(expense.id);
    expect(after.pending_amount).toBe(0);
    expect(after.status).toBe('settled');
    expect(calculateFriendBalance(friend.id).netBalance).toBe(0);
  });
});
