import type { ReactNode } from 'react';

export function LedgerRow({
  title,
  description,
  amount,
  amountTone = 'default',
  leading,
  trailing,
  status,
  onClick,
}: {
  title: string;
  description?: string;
  amount: string;
  amountTone?: 'default' | 'positive' | 'negative';
  leading?: ReactNode;
  trailing?: ReactNode;
  status?: ReactNode;
  onClick?: () => void;
}) {
  const amountClass = amountTone === 'positive'
    ? 'text-semantic-success'
    : amountTone === 'negative'
      ? 'text-semantic-error'
      : 'text-[var(--color-text-primary)]';
  const content = (
    <>
      {leading && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]" aria-hidden="true">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-[var(--color-text-primary)]">{title}</span>
        {description && <span className="mt-0.5 block truncate text-xs text-[var(--color-text-muted)]">{description}</span>}
        {status && <span className="mt-1 inline-flex">{status}</span>}
      </span>
      <span className={`shrink-0 text-sm font-semibold tabular-nums ${amountClass}`}>{amount}</span>
      {trailing && <span className="shrink-0">{trailing}</span>}
    </>
  );
  const classes = 'flex w-full items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-left';
  return onClick ? (
    <button type="button" onClick={onClick} className={`${classes} min-h-16 transition-colors hover:bg-[var(--color-surface-secondary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-action-primary-text)]`}>
      {content}
    </button>
  ) : (
    <div className={classes}>{content}</div>
  );
}
