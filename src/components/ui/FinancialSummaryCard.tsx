import type { ReactNode } from 'react';

export function FinancialSummaryCard({
  label,
  value,
  detail,
  icon,
  tone = 'default',
  className = '',
}: {
  label: string;
  value: string;
  detail?: string;
  icon?: ReactNode;
  tone?: 'default' | 'positive' | 'negative';
  className?: string;
}) {
  const valueTone = tone === 'positive'
    ? 'text-semantic-success'
    : tone === 'negative'
      ? 'text-semantic-error'
      : 'text-[var(--color-text-primary)]';
  return (
    <section className={`rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 ${className}`.trim()} aria-label={label}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-[var(--color-text-secondary)]">{label}</p>
        {icon && <span aria-hidden="true" className="text-[var(--color-text-muted)]">{icon}</span>}
      </div>
      <p className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${valueTone}`}>{value}</p>
      {detail && <p className="mt-1 text-xs text-[var(--color-text-muted)]">{detail}</p>}
    </section>
  );
}
