import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { calculateFriendBalance, listExpensesForFriend, listFriends, recordRepayment, getExpenseParticipants } from '../lib/db';
import { formatCurrency, currencySymbol } from '../lib/utils';
import { Avatar } from '../components/Avatar';
import { useToast } from '../components/ToastContext';
import { PaymentMethod } from '../types';

const METHODS: PaymentMethod[] = ['UPI', 'Cash', 'Bank Transfer', 'Card', 'Other'];

export function RecordRepayment() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const friends = listFriends();

  const [friendId, setFriendId] = useState(params.get('friend') || '');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [mode, setMode] = useState<'general' | 'specific'>('general');
  const [direction, setDirection] = useState<'from_friend' | 'to_friend'>('from_friend');
  const [expenseId, setExpenseId] = useState<string>('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [pickerOpen, setPickerOpen] = useState(!friendId);

  const balance = friendId ? calculateFriendBalance(friendId) : null;
  const pendingExpenses = friendId
    ? listExpensesForFriend(friendId).filter((e) => getExpenseParticipants(e.id)
        .some((participant) => participant.friend_id === friendId && participant.pending_amount > 0))
    : [];

  const amountNum = parseFloat(amount) || 0;
  const maxAmount = direction === 'to_friend' ? (balance?.iOweThem ?? 0) : (balance?.pending ?? 0);
  const selectedPending = mode === 'specific'
    ? getExpenseParticipants(expenseId).find((participant) => participant.friend_id === friendId)?.pending_amount || 0
    : maxAmount;
  const overpaying = amountNum > selectedPending;

  function save() {
    if (!friendId || amountNum <= 0 || overpaying) return;
    const friend = friends.find((f) => f.id === friendId);
    recordRepayment({
      friend_id: friendId,
      amount: amountNum,
      payment_method: method,
      expense_id: mode === 'specific' ? expenseId || undefined : undefined,
      transaction_reference: reference.trim() || undefined,
      notes: notes.trim() || undefined,
      direction,
    });
    const updated = calculateFriendBalance(friendId);
    toast(direction === 'to_friend' ? `${formatCurrency(amountNum)} paid to ${friend?.name}. Updated balance: ${formatCurrency(Math.abs(updated.netBalance))}` : `${formatCurrency(amountNum)} received from ${friend?.name}. Updated balance: ${formatCurrency(Math.max(updated.pending, 0))} pending`);
    navigate(`/friends/${friendId}`);
  }

  if (pickerOpen) {
    return (
      <div className="px-4 pt-6 safe-top">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="w-11 h-11 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-center" aria-label="Go back">
            <ArrowLeft size={18} />
          </button>
          <h1 className="font-semibold text-lg">Record Repayment</h1>
        </div>
        <p className="text-sm text-[var(--color-text-secondary)] mb-3">Who paid you back?</p>
        <div className="flex flex-col gap-1">
          {friends.map((f) => {
            const b = calculateFriendBalance(f.id);
            return (
              <button
                key={f.id}
                onClick={() => { setFriendId(f.id); setPickerOpen(false); }}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-[var(--color-surface-secondary)] text-left"
              >
                <Avatar name={f.name} size={40} />
                <span className="flex-1 font-medium">{f.name}</span>
                <span className="text-sm text-[var(--color-text-muted)] amount-tabular">{formatCurrency(b.pending)}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const friend = friends.find((f) => f.id === friendId);

  return (
    <div className="px-4 pt-6 pb-8 safe-top">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => setPickerOpen(true)} className="w-11 h-11 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-center" aria-label="Choose friend">
          <ArrowLeft size={18} />
        </button>
        <Avatar name={friend?.name || ''} size={36} />
        <div>
          <h1 className="font-semibold">{friend?.name}</h1>
          <p className="text-xs text-[var(--color-text-muted)]">Owes you {formatCurrency(balance?.pending || 0)}</p>
        </div>
      </div>

      <div className="flex gap-2 mb-5">
        <button onClick={() => { setDirection('from_friend'); setMode('general'); }} className={`flex-1 rounded-xl py-2 text-sm font-medium ${direction === 'from_friend' ? 'bg-[var(--color-action-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'}`}>Received from friend</button>
        <button onClick={() => { setDirection('to_friend'); setMode('general'); }} className={`flex-1 rounded-xl py-2 text-sm font-medium ${direction === 'to_friend' ? 'bg-[var(--color-action-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'}`}>Paid to friend</button>
      </div>

      <p className="text-sm text-[var(--color-text-secondary)] mb-2">{direction === 'to_friend' ? 'Amount paid' : 'Amount received'}</p>
      <div className="flex items-center gap-1 mb-2">
        <span className="text-3xl font-bold text-[var(--color-text-muted)]">{currencySymbol()}</span>
        <input
          autoFocus
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
          placeholder="0"
          inputMode="decimal"
          className="text-4xl font-extrabold bg-transparent outline-none w-full amount-tabular"
        />
      </div>
      {maxAmount > 0 && (
        <button onClick={() => setAmount(String(maxAmount))} className="text-xs font-medium text-[var(--color-primary)] mb-4">
          Mark full amount ({formatCurrency(maxAmount)})
        </button>
      )}
      {overpaying && <p className="text-xs text-[var(--color-warning)] mb-4">This is more than what {friend?.name} currently owes.</p>}

      <p className="text-sm font-medium text-[var(--color-text-secondary)] mb-2">Payment method</p>
      <div className="flex flex-wrap gap-2 mb-5">
        {METHODS.map((m) => (
          <button
            key={m}
            onClick={() => setMethod(m)}
            className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${method === m ? 'bg-[var(--color-action-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'}`}
          >
            {m}
          </button>
        ))}
      </div>

      {direction === 'from_friend' && <p className="text-sm font-medium text-[var(--color-text-secondary)] mb-2">Apply to</p>}
      {direction === 'from_friend' && <div className="flex gap-2 mb-4">
        <button onClick={() => setMode('general')} className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${mode === 'general' ? 'bg-[var(--color-action-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'}`}>
          General repayment
        </button>
        <button onClick={() => setMode('specific')} className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${mode === 'specific' ? 'bg-[var(--color-action-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'}`}>
          Specific expense
        </button>
      </div>}

      {mode === 'specific' && (
        <div className="flex flex-col gap-2 mb-5">
          {pendingExpenses.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">No pending expenses for this friend.</p>
          ) : (
            pendingExpenses.map((e) => {
              const part = getExpenseParticipants(e.id).find((p) => p.friend_id === friendId);
              return (
                <button
                  key={e.id}
                  onClick={() => setExpenseId(e.id)}
                  className={`flex items-center justify-between p-3 rounded-xl border text-left ${expenseId === e.id ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]' : 'border-[var(--color-border)]'}`}
                >
                  <span className="font-medium text-sm">{e.title}</span>
                  <span className="flex items-center gap-2 text-sm">
                    {formatCurrency(part?.pending_amount || 0)} pending
                    {expenseId === e.id && <Check size={14} className="text-[var(--color-primary)]" />}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}

      <input aria-label="Transaction reference" autoComplete="off" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Transaction reference (optional)" className="input mb-3" />
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" rows={2} className="input resize-none mb-6" />

      <button
        onClick={save}
        disabled={amountNum <= 0 || overpaying || (mode === 'specific' && !expenseId)}
        className="w-full bg-[var(--color-action-primary)] disabled:opacity-50 text-white font-medium rounded-xl py-3.5"
      >
        Record Repayment
      </button>
    </div>
  );
}
