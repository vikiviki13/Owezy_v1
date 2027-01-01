import { ExpenseStatus } from '../types';

const STYLES: Record<ExpenseStatus, { bg: string; fg: string; label: string }> = {
  pending: { bg: 'var(--color-status-pending-bg)', fg: 'var(--color-status-pending-fg)', label: 'Pending' },
  partial: { bg: 'var(--color-status-partial-bg)', fg: 'var(--color-status-partial-fg)', label: 'Partial' },
  settled: { bg: 'var(--color-primary-soft)', fg: 'var(--color-action-primary-text)', label: 'Settled' },
};

export function StatusBadge({ status }: { status: ExpenseStatus }) {
  const s = STYLES[status];
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
      style={{ background: s.bg, color: s.fg }}
    >
      {s.label}
    </span>
  );
}
