import type { ReactNode } from 'react';

export type StatusTone = 'success' | 'warning' | 'error' | 'info';

const toneClasses: Record<StatusTone, string> = {
  success: 'bg-semantic-success text-semantic-success',
  warning: 'bg-semantic-warning text-semantic-warning',
  error: 'bg-semantic-error text-semantic-error',
  info: 'bg-semantic-info text-semantic-info',
};

export function StatusMessage({
  tone,
  title,
  children,
  className = '',
}: {
  tone: StatusTone;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border border-current/15 px-4 py-3 text-sm ${toneClasses[tone]} ${className}`.trim()}
    >
      {title && <p className="mb-1 font-semibold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}
