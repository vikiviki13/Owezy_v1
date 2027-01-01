import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  helperText?: string;
  error?: string;
  leadingAdornment?: ReactNode;
  trailingAdornment?: ReactNode;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, helperText, error, id, leadingAdornment, trailingAdornment, className = '', ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const message = error || helperText;

  return (
    <div className="grid gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-[var(--color-text-primary)]">
        {label}
        {props.required && <span aria-hidden="true" className="ml-1 text-semantic-error">*</span>}
      </label>
      <div className={`flex min-h-11 items-center gap-2 rounded-xl border bg-[var(--color-surface)] px-3 transition-colors focus-within:border-[var(--color-action-primary-text)] focus-within:ring-2 focus-within:ring-[var(--color-action-primary-text)]/15 ${error ? 'border-[var(--color-status-error-text)]' : 'border-[var(--color-border)]'} ${props.disabled ? 'bg-[var(--color-surface-secondary)] opacity-70' : ''}`}>
        {leadingAdornment && <span className="shrink-0 text-[var(--color-text-muted)]">{leadingAdornment}</span>}
        <input
          {...props}
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={`min-w-0 flex-1 bg-transparent py-2 text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)] disabled:cursor-not-allowed ${className}`.trim()}
        />
        {trailingAdornment && <span className="shrink-0">{trailingAdornment}</span>}
      </div>
      {message && (
        <p id={messageId} className={error ? 'text-sm text-semantic-error' : 'text-sm text-[var(--color-text-muted)]'}>
          {message}
        </p>
      )}
    </div>
  );
});
