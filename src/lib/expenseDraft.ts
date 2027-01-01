import type { Friend } from '../types';
import { formatCurrency, formatDate, todayDate } from './utils';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function dateToIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isoToDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export function shiftIsoDate(date: string, days: number): string {
  const shifted = isoToDate(date);
  shifted.setDate(shifted.getDate() + days);
  return dateToIso(shifted);
}

// Month arithmetic that clamps to the target month's last day instead of
// rolling over (31 May minus 3 months is 28/29 Feb, not 3 Mar).
export function shiftIsoMonths(date: string, months: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const target = new Date(year, month - 1 + months, 1, 12);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return dateToIso(target);
}

export function expenseDateLabel(date: string, currentDate = todayDate()): string {
  if (date === currentDate) return `Today, ${formatDate(date)}`;
  if (date === shiftIsoDate(currentDate, -1)) return `Yesterday, ${formatDate(date)}`;
  return formatDate(date);
}

export function expenseDateError(date: string, currentDate = todayDate()): string | undefined {
  if (!ISO_DATE_PATTERN.test(date) || dateToIso(isoToDate(date)) !== date) {
    return 'Choose a valid expense date.';
  }
  if (date > currentDate) return 'Expense date cannot be in the future.';
  return undefined;
}

function preferredFriendName(friend: Friend): string {
  const nickname = friend.nickname?.trim();
  if (nickname) return nickname;
  return friend.name.trim().split(/\s+/)[0] || friend.name;
}

export function buildExpenseWhatsAppMessage({
  friend,
  amount,
  reason,
  description,
  category,
  expenseDate,
  pendingBalance,
}: {
  friend: Friend;
  amount: number;
  reason: string;
  description?: string;
  category?: string;
  expenseDate: string;
  pendingBalance: number;
}): string {
  // Build a rich label: "Barbeque Nation · Team lunch · Food"
  const parts: string[] = [];
  const reasonIsCategory = reason && category && reason === category;
  if (reason && !reasonIsCategory) parts.push(reason);
  if (description) parts.push(description);
  if (category) parts.push(category);
  const label = parts.length ? parts.join(' · ') : reason;
  return [
    `Hi ${preferredFriendName(friend)} 👋`,
    '',
    `I paid ${formatCurrency(amount)} for ${label} on ${formatDate(expenseDate)}.`,
    '',
    `Your pending balance is now ${formatCurrency(pendingBalance)}.`,
  ].join('\n');
}