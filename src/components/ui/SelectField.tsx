import { useId, type SelectHTMLAttributes } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label: string;
  options: SelectOption[];
  placeholder?: string;
  helperText?: string;
  error?: string;
}

export function SelectField({
  label,
  options,
  placeholder,
  helperText,
  error,
  id,
  className = '',
  ...props
}: SelectFieldProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const messageId = `${selectId}-message`;
  const message = error || helperText;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={selectId} className="text-sm font-medium text-[var(--color-text-primary)]">{label}</label>
      <select
        {...props}
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={`min-h-11 w-full rounded-xl border bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus-visible:border-[var(--color-action-primary-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-action-primary-text)]/15 disabled:cursor-not-allowed disabled:bg-[var(--color-surface-secondary)] ${error ? 'border-[var(--color-status-error-text)]' : 'border-[var(--color-border)]'} ${className}`.trim()}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
      </select>
      {message && <p id={messageId} className={error ? 'text-sm text-semantic-error' : 'text-sm text-[var(--color-text-muted)]'}>{message}</p>}
    </div>
  );
}
