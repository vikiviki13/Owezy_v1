# Owezy UI primitives

Reusable React primitives that correspond to the Owezy Figma library. Import from `src/components/ui`:

```tsx
import {
  Button,
  TextField,
  SelectField,
  CheckboxField,
  RadioGroup,
  SegmentedControl,
  StatusMessage,
  Skeleton,
  SkeletonText,
  FinancialSummaryCard,
  LedgerRow,
} from './components/ui';
```

## Actions

```tsx
<Button variant="primary" loading={saving} onClick={saveExpense}>Save expense</Button>
<Button variant="secondary" leadingIcon={<Plus aria-hidden="true" />}>Add another</Button>
<Button variant="danger" size="sm">Delete draft</Button>
```

- Variants: `primary`, `secondary`, `ghost`, `danger`.
- Sizes: `sm`, `md`, `lg`.
- Loading disables the action, exposes `aria-busy`, and replaces the leading icon with a spinner.
- Use `type="submit"` only when the button submits a form; the default is `button`.

## Form controls

```tsx
<TextField
  label="Expense name"
  value={name}
  onChange={(event) => setName(event.target.value)}
  error={nameError}
/>

<SelectField
  label="Category"
  value={category}
  onChange={(event) => setCategory(event.target.value)}
  options={[{ value: 'food', label: 'Food' }, { value: 'travel', label: 'Travel' }]}
/>

<CheckboxField
  label="Include this expense"
  checked={included}
  onChange={(event) => setIncluded(event.target.checked)}
  description="Include this item in the shared total."
/>

<RadioGroup
  label="Split method"
  value={method}
  onValueChange={setMethod}
  options={[
    { value: 'equal', label: 'Equally' },
    { value: 'custom', label: 'Custom amounts' },
  ]}
/>

<SegmentedControl
  label="Period"
  value={period}
  onValueChange={setPeriod}
  options={[
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
    { value: 'year', label: 'Year' },
  ]}
/>
```

- Keep visible labels persistent; placeholders are not labels.
- Pass errors as text. The field sets `aria-invalid` and associates the message using `aria-describedby`.
- RadioGroup uses a fieldset and legend. Keep option values stable and unique.
- SegmentedControl is for mutually exclusive view or filter modes, not form submission.

## Finance and feedback

```tsx
<FinancialSummaryCard
  label="You are owed"
  value="₹12,450.00"
  detail="Across 8 friends"
  tone="positive"
/>

<LedgerRow
  title="Dinner with friends"
  description="12 Dec · Food · Paid by you"
  amount="₹1,200.00"
  amountTone="negative"
  onClick={() => openExpense(expenseId)}
/>

<StatusMessage tone="success" title="Expense saved">
  Your expense is now included in the group balance.
</StatusMessage>
```

- Financial values should be formatted by the domain/currency layer before they reach presentation components.
- Owezy records expenses and repayments; it does not initiate or process bank transfers.
- Use `StatusMessage` for contextual inline status, and `ToastProvider` for brief transient feedback. Avoid announcing the same event twice.
- Use `Skeleton` or `SkeletonText` while the corresponding content is loading. Preserve approximate final geometry and respect reduced-motion preferences.

## Token contract

Semantic CSS roles are defined in `src/design-system-tokens.css` and mirror the Figma variables:

- Action surfaces: `--color-action-primary`, `--color-action-primary-hover`, `--color-action-primary-foreground`.
- Inline action text: `--color-action-primary-text`.
- Destructive actions: `--color-action-danger` and `--color-action-danger-foreground`.
- Status foregrounds: `--color-status-{success|warning|error|info}-text`.
- Status surfaces: `--color-status-{success|warning|error|info}-surface`.

Use the foreground token with its paired surface/action token. Destructive buttons use the dedicated dark-red action pair in both themes. Do not use the bright dark-mode text token as a filled button background. Recheck contrast whenever a token or surface changes.

## Adoption

These primitives are the shared starting point. Existing routes may still contain legacy inline controls. Migrate one workflow at a time, preserving its validation, form semantics, loading behavior, and business logic. Do not replace a workflow's behavior with a visual-only component.
