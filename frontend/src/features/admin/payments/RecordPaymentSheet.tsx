import { useState } from 'react';
import { SelectField } from '@/components/form/SelectField';
import { TextField } from '@/components/form/TextField';
import { useLisbonToday } from '@/lib/useLisbonToday';
import { centsToInput, formatCents, parseEuros } from '@/lib/money';
import { FormSheet } from '../setup/FormSheet';
import { useFormProblems } from '../setup/useFormProblems';
import { isPaymentMethod, PAYMENT_METHODS, type PaymentMethod } from './model';
import { useRecordPayment } from './usePayments';

const LABELS = {
  'payment-amount': 'Amount (€)',
  'payment-method': 'Method',
  'payment-date': 'Paid on',
};
// A 400 names the request property, a 422 the rule's label: both meet in one normalised key.
const FIELD_MAP = {
  amountcents: 'payment-amount',
  amount: 'payment-amount',
  method: 'payment-method',
  paidon: 'payment-date',
};

/**
 * Records a payment (US-21, RN-17). The amount starts at what is still due, typed in euros and read as exact cents; partial
 * payments are fine, more than is due is the API's refusal (RN-19). The date is a Lisbon calendar day, never after today.
 */
export function RecordPaymentSheet({
  subscriptionId,
  outstandingCents,
  onSaved,
  onClose,
  onCloseAutoFocus,
}: {
  subscriptionId: string;
  outstandingCents: number;
  onSaved: (answer: {
    amountCents: number;
    paymentStatus: string;
    outstandingCents: number | undefined;
  }) => void;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const record = useRecordPayment(subscriptionId);
  const today = useLisbonToday();
  const [amount, setAmount] = useState(outstandingCents > 0 ? centsToInput(outstandingCents) : '');
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [paidOn, setPaidOn] = useState(today);
  const { problems, fail, clear } = useFormProblems(record.error, FIELD_MAP);

  const submit = () => {
    const missing: Record<string, string> = {};
    const cents = parseEuros(amount);
    if (cents === null || cents === 0) {
      missing['payment-amount'] = amount.trim()
        ? 'Enter an amount in euros with at most two decimals, such as 19.99.'
        : 'Enter the amount in euros';
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn))
      missing['payment-date'] = 'Enter the day of the payment';
    else if (paidOn > today) missing['payment-date'] = 'A payment cannot be dated after today.';
    if (Object.keys(missing).length > 0 || cents === null) {
      fail(missing);
      return;
    }
    clear();
    record.mutate(
      { amountCents: cents, method, paidOn },
      {
        onSuccess: (answer) => {
          onSaved({ amountCents: cents, ...answer });
        },
      },
    );
  };

  return (
    <FormSheet
      title="Record a payment"
      description={
        outstandingCents > 0
          ? `${formatCents(outstandingCents)} is still due. A partial payment is fine.`
          : 'Nothing is due on this subscription.'
      }
      submitLabel="Record payment"
      pendingLabel="Recording…"
      pending={record.isPending}
      problems={problems}
      labels={LABELS}
      onSubmit={submit}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <TextField
        id="payment-amount"
        label="Amount (€)"
        hint="In euros, up to two decimals, for example 19.99."
        inputMode="decimal"
        autoComplete="off"
        maxLength={10}
        required
        value={amount}
        error={problems?.fields['payment-amount']}
        onChange={(event) => {
          setAmount(event.target.value);
        }}
      />
      <SelectField
        id="payment-method"
        label="Method"
        value={method}
        error={problems?.fields['payment-method']}
        onChange={(event) => {
          if (isPaymentMethod(event.target.value)) setMethod(event.target.value);
        }}
      >
        {PAYMENT_METHODS.map((option) => (
          <option key={option.method} value={option.method}>
            {option.label}
          </option>
        ))}
      </SelectField>
      <TextField
        id="payment-date"
        label="Paid on"
        type="date"
        max={today}
        required
        value={paidOn}
        error={problems?.fields['payment-date']}
        onChange={(event) => {
          setPaidOn(event.target.value);
        }}
      />
    </FormSheet>
  );
}
