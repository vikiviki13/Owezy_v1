export interface SegmentedOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export function SegmentedControl({
  label,
  value,
  onValueChange,
  options,
  disabled = false,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SegmentedOption[];
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-2">
      <span className="text-sm font-medium text-[var(--color-text-primary)]">{label}</span>
      <div role="group" aria-label={label} className="inline-flex w-full gap-1 rounded-xl bg-[var(--color-surface-secondary)] p-1">
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              disabled={disabled || option.disabled}
              aria-pressed={selected}
              onClick={() => onValueChange(option.value)}
              className={`min-h-10 flex-1 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-action-primary-text)] disabled:cursor-not-allowed disabled:opacity-50 ${selected ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-sm' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
