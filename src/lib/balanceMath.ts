import { roundCurrency } from './utils';

// Pairwise owner<->friend position for ONE expense, allocating every
// purchase-time contribution exactly once.
//
// Each person (owner + participants) has a share and an amount paid at
// purchase time. Someone who paid more than their share (surplus) covered
// the people who paid less than theirs (deficit). The friend's deficit is
// owed to the surplus pool in proportion to each surplus; only the owner's
// slice is money the friend owes the owner. Symmetrically, the friend's
// surplus is owed back by the deficit pool; only the owner's slice is money
// the owner owes the friend.
//
// The previous formula subtracted the friend's contribution from their share
// AND credited the same contribution against the owner's share, double-
// counting it (share 500 + paid 600 + owner share 500 reported "you owe
// 500" instead of 100). It also ignored a paying friend who was not a
// participant. Both are fixed here: share defaults to 0 for non-participants.

export interface BalanceExpense {
  owner_share: number;
  total_amount: number;
  payment_contributions?: { payer_id: string; amount: number }[];
}

export interface BalanceParticipant {
  friend_id: string;
  share_amount: number;
}

export interface FriendExpensePosition {
  /** Money this friend owes the owner from this expense, before repayments. */
  theyOwe: number;
  /** Money the owner owes this friend from this expense, before repayments. */
  iOwe: number;
}

export function expensePaymentsOf(expense: BalanceExpense) {
  return expense.payment_contributions?.length
    ? expense.payment_contributions
    : [{ payer_id: 'owner', amount: expense.total_amount }];
}

export function paidByPayer(expense: BalanceExpense, payerId: string): number {
  return roundCurrency(
    expensePaymentsOf(expense)
      .filter((payment) => payment.payer_id === payerId)
      .reduce((sum, payment) => sum + payment.amount, 0),
  );
}

export function expenseFriendPosition(
  expense: BalanceExpense,
  participants: BalanceParticipant[],
  friendId: string,
): FriendExpensePosition {
  const shareOf = (id: string) =>
    id === 'owner'
      ? expense.owner_share
      : participants
          .filter((part) => part.friend_id === id)
          .reduce((sum, part) => sum + part.share_amount, 0);

  const people = new Set<string>(['owner', friendId]);
  participants.forEach((part) => people.add(part.friend_id));
  expensePaymentsOf(expense).forEach((payment) => people.add(payment.payer_id));

  let totalSurplus = 0;
  let totalDeficit = 0;
  let ownerSurplus = 0;
  let ownerDeficit = 0;
  let friendSurplus = 0;
  let friendDeficit = 0;

  for (const person of people) {
    const diff = roundCurrency(paidByPayer(expense, person) - shareOf(person));
    if (diff > 0) {
      totalSurplus = roundCurrency(totalSurplus + diff);
      if (person === 'owner') ownerSurplus = diff;
      if (person === friendId) friendSurplus = diff;
    } else if (diff < 0) {
      totalDeficit = roundCurrency(totalDeficit - diff);
      if (person === 'owner') ownerDeficit = -diff;
      if (person === friendId) friendDeficit = -diff;
    }
  }

  const theyOwe = friendDeficit > 0
    ? totalSurplus > 0
      ? roundCurrency((friendDeficit * ownerSurplus) / totalSurplus)
      : friendDeficit
    : 0;
  const iOwe = friendSurplus > 0
    ? totalDeficit > 0
      ? roundCurrency((friendSurplus * ownerDeficit) / totalDeficit)
      : 0
    : 0;

  return { theyOwe, iOwe };
}
