import { useId } from 'react';

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function RadioGroup({
  label,
  name,
  value,
  onValueChange,
  options,
  direction = 'vertical',
  disabled = false,
}: {
  label: string;
  name?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: RadioOption[];
  direction?: 'vertical' | 'horizontal';
  disabled?: boolean;
}) {
  const generatedName = useId();
  const groupName = name ?? generatedName;
  return (
    <fieldset className="grid gap-3" disabled={disabled}>
      <legend className="text-sm font-semibold text-[var(--color-text-primary)]">{label}</legend>
      <div className={direction === 'horizontal' ? 'flex flex-wrap gap-4' : 'grid gap-3'}>
        {options.map((option) => {
          const id = `${groupName}-${option.value}`;
          return (
            <div key={option.value} className="flex items-start gap-3">
              <input
                id={id}
                type="radio"
                name={groupName}
                value={option.value}
                checked={value === option.value}
                disabled={disabled || option.disabled}
                onChange={() => onValueChange(option.value)}
                className="mt-0.5 size-5 shrink-0 accent-[var(--color-action-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-action-primary-text)]"
              />
              <div className="grid gap-0.5">
                <label htmlFor={id} className="text-sm font-medium text-[var(--color-text-primary)]">{option.label}</label>
                {option.description && <p className="text-sm text-[var(--color-text-muted)]">{option.description}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
