import { Friend } from '../types';
import { StatementResult } from './db';
import { formatCurrency, formatDate, formatDateShort } from './utils';
import { normalizePhoneToE164 } from './phone';

export function buildStatementMessage(friend: Friend, fromDate: string, toDate: string, stmt: StatementResult): string {
  const lines: string[] = [];
  lines.push(`Hi ${friend.name.split(' ')[0]} 👋`);
  lines.push('');
  lines.push('Here is the expense summary I have noted.');
  lines.push('');
  lines.push(`Period: ${formatDate(fromDate)} – ${formatDate(toDate)}`);
  lines.push('');
  lines.push(`Opening Balance: ${formatCurrency(stmt.openingBalance)}`);
  lines.push(`Expenses Added: ${formatCurrency(stmt.periodExpenses)}`);
  lines.push(`Amount Received: ${formatCurrency(stmt.periodRepayments)}`);
  if (stmt.periodPaidToFriend > 0) lines.push(`Amount Paid to Friend: ${formatCurrency(stmt.periodPaidToFriend)}`);
  if (stmt.periodAdvanced > 0) lines.push(`Friend Paid Towards Your Share: ${formatCurrency(stmt.periodAdvanced)}`);
  lines.push('');
  lines.push(`Pending Amount: ${formatCurrency(stmt.closingBalance)}`);

  if (stmt.entries.length) {
    lines.push('');
    lines.push('Transactions:');
    lines.push('');
    stmt.entries.forEach((e) => {
      const label = e.kind === 'repayment'
        ? (e.direction === 'to_friend' ? 'Paid to friend' : 'Received')
        : e.title;
      const sign = e.sign < 0 ? '-' : '+';
      lines.push(`${formatDateShort(e.date)} — ${label} — ${sign}${formatCurrency(e.amount)}`);
    });
  }

  lines.push('');
  lines.push(`Total Pending: ${formatCurrency(stmt.closingBalance)}`);
  return lines.join('\n');
}

export function buildReminderMessage(friend: Friend, pending: number): string {
  return `Hey ${friend.name.split(' ')[0]} 👋\nJust sharing the pending amount I have recorded.\nCurrent balance: ${formatCurrency(pending)}.`;
}

// wa.me requires the full international number. Friends added by hand often
// store a bare 10-digit local number, so normalize before building the link;
// an unusable number falls back to WhatsApp's contact picker instead of a
// dead chat.
export function buildWhatsAppChatUrl(text: string, phone?: string): string {
  const e164 = normalizePhoneToE164(phone);
  const base = e164 ? `https://wa.me/${e164.slice(1)}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function shareToWhatsApp(text: string, phone?: string) {
  window.open(buildWhatsAppChatUrl(text, phone), '_blank', 'noopener,noreferrer');
}

export async function nativeShare(text: string, title: string) {
  if (navigator.share) {
    try {
      await navigator.share({ text, title });
      return true;
    } catch {
      return false;
    }
  }
  return copyToClipboard(text);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Share App
// ---------------------------------------------------------------------------

export const APP_URL = 'https://share-gilt-three.vercel.app';

// Referral codes are designed but not yet enabled. When enabled, pass the
// user's referral code to buildAppShareUrl and it will append ?ref=USER123.
const REFERRALS_ENABLED = false;

export function buildAppShareUrl(referralCode?: string): string {
  if (REFERRALS_ENABLED && referralCode) return `${APP_URL}?ref=${encodeURIComponent(referralCode)}`;
  return APP_URL;
}

export const APP_SHARE_SUBJECT = 'Check out Owezy';
export const APP_SHARE_SHORT_TEXT = 'Track shared expenses and repayments with friends.';

export function buildAppShareMessage(url = buildAppShareUrl()): string {
  return [
    'Hey! 👋',
    '',
    "I've been using Owezy to track shared expenses, repayments, and pending balances with friends.",
    '',
    "It's simple, clean, and makes splitting bills super easy.",
    '',
    'Download Owezy here:',
    url,
    '',
    "Let's keep our expenses organized!",
  ].join('\n');
}

export function openShareUrl(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildTelegramShareUrl(text: string, url: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
}

export function buildSmsShareUrl(text: string): string {
  return `sms:?&body=${encodeURIComponent(text)}`;
}

export function buildEmailShareUrl(subject: string, text: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

export type NativeShareResult = 'shared' | 'cancelled' | 'failed' | 'unsupported';

export async function shareAppNatively(title: string, text: string, url: string): Promise<NativeShareResult> {
  if (!navigator.share) return 'unsupported';
  try {
    await navigator.share({ title, text, url });
    return 'shared';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    return 'failed';
  }
}

export async function copyAppLink(): Promise<boolean> {
  return copyToClipboard(buildAppShareUrl());
}
