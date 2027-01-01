import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

export interface CheckboxFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  description?: string;
}

export function CheckboxField({ label, description, id, className = '', ...props }: CheckboxFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = `${inputId}-description`;
  return (
    <div className="flex items-start gap-3">
      <input
        {...props}
        id={inputId}
        type="checkbox"
        aria-describedby={description ? descriptionId : undefined}
        className={`mt-0.5 size-5 shrink-0 rounded border-[var(--color-border)] accent-[var(--color-action-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-action-primary-text)] ${className}`.trim()}
      />
      <div className="grid gap-0.5">
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--color-text-primary)]">{label}</label>
        {description && <p id={descriptionId} className="text-sm text-[var(--color-text-muted)]">{description}</p>}
      </div>
    </div>
  );
}
