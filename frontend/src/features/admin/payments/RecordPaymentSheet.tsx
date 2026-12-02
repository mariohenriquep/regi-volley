import { useState } from 'react';
import { SelectField } from '@/components/form/SelectField';
import { TextField } from '@/components/form/TextField';
import { useLisbonToday } from '@/lib/useLisbonToday';
import { centsToInput, formatCents, parseEuros } from '@/lib/money';
import { FormSheet } from '../setup/FormSheet';
import { useFormProblems } from '../setup/useFormProblems';
import { isPaymentMethod, PAYMENT_METHODS, type PaymentMethod } from './model';
import { useRecordPayment } from './usePayments';
import { DateField } from '@/components/form/DateField';
import { t } from '@/i18n';

/** Read when rendering, so the error summary follows the active language. */
const labels = () => ({
  'payment-amount': t.recordPayment.amount,
  'payment-method': t.recordPayment.method,
  'payment-date': t.recordPayment.paidOn,
});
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
        ? t.recordPayment.badAmount
        : t.recordPayment.enterAmount;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn)) missing['payment-date'] = t.recordPayment.enterDay;
    else if (paidOn > today) missing['payment-date'] = t.recordPayment.future;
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
      title={t.recordPayment.title}
      description={
        outstandingCents > 0
          ? t.recordPayment.due(formatCents(outstandingCents))
          : t.recordPayment.nothingDue
      }
      submitLabel={t.recordPayment.submit}
      pendingLabel={t.recordPayment.pending}
      pending={record.isPending}
      problems={problems}
      labels={labels()}
      onSubmit={submit}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <TextField
        id="payment-amount"
        label={t.recordPayment.amount}
        hint={t.recordPayment.amountHint}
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
        label={t.recordPayment.method}
        value={method}
        error={problems?.fields['payment-method']}
        onChange={(event) => {
          if (isPaymentMethod(event.target.value)) setMethod(event.target.value);
        }}
      >
        {PAYMENT_METHODS.map((option) => (
          <option key={option} value={option}>
            {t.payments.methods[option]}
          </option>
        ))}
      </SelectField>
      <DateField
        id="payment-date"
        label={t.recordPayment.paidOn}
        required
        value={paidOn}
        error={problems?.fields['payment-date']}
        onChange={setPaidOn}
      />
    </FormSheet>
  );
}
