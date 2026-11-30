import { useState } from 'react';
import { SelectField } from '@/components/form/SelectField';
import { TextField } from '@/components/form/TextField';
import { useLisbonToday } from '@/lib/useLisbonToday';
import { usePlans } from '../setup/plans/usePlans';
import { priceText, termsText } from '../setup/plans/model';
import { FormSheet } from '../setup/FormSheet';
import { useFormProblems } from '../setup/useFormProblems';
import { useAssignPlan } from '../payments/usePayments';

const LABELS = { 'assign-plan': 'Plan', 'assign-start': 'Starts on' };
const FIELD_MAP = { planid: 'assign-plan', plan: 'assign-plan', startdate: 'assign-start' };

/**
 * Gives a member a plan (US-20): a new subscription with the plan's terms and price as they are today, starting on the chosen
 * day (today by default). An overlap with what the member already holds is the API's refusal (RN-16), shown in the sheet.
 */
export function AssignPlanSheet({
  memberId,
  memberName,
  onSaved,
  onClose,
  onCloseAutoFocus,
}: {
  memberId: string;
  memberName: string;
  onSaved: (planName: string) => void;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const assign = useAssignPlan(memberId);
  const plans = usePlans();
  const today = useLisbonToday();
  const [planId, setPlanId] = useState('');
  const [startDate, setStartDate] = useState(today);
  const { problems, fail, clear } = useFormProblems(assign.error, FIELD_MAP);
  const options = plans.data ?? [];
  const chosen = options.find((plan) => plan.id === planId);

  const submit = () => {
    const missing: Record<string, string> = {};
    if (!chosen) missing['assign-plan'] = 'Choose a plan';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) missing['assign-start'] = 'Enter the first day';
    if (Object.keys(missing).length > 0 || !chosen) {
      fail(missing);
      return;
    }
    clear();
    assign.mutate(
      { planId: chosen.id, startDate },
      {
        onSuccess: () => {
          onSaved(chosen.name);
        },
      },
    );
  };

  return (
    <FormSheet
      title={`Assign a plan to ${memberName}`}
      description="The subscription keeps today's price and terms of the plan. It is pending until it is paid."
      submitLabel="Assign plan"
      pendingLabel="Assigning…"
      pending={assign.isPending}
      problems={problems}
      labels={LABELS}
      onSubmit={submit}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <SelectField
        id="assign-plan"
        label="Plan"
        value={planId}
        disabled={plans.isPending}
        hint={
          plans.isPending
            ? 'Loading plans…'
            : options.length === 0
              ? 'There are no plans yet: add one under Admin, Plans.'
              : chosen
                ? [termsText(chosen), priceText(chosen)].filter(Boolean).join(' · ')
                : undefined
        }
        error={problems?.fields['assign-plan']}
        onChange={(event) => {
          setPlanId(event.target.value);
        }}
      >
        <option value="">Choose a plan</option>
        {options.map((plan) => (
          <option key={plan.id} value={plan.id}>
            {plan.name}
          </option>
        ))}
      </SelectField>
      <TextField
        id="assign-start"
        label="Starts on"
        type="date"
        required
        value={startDate}
        error={problems?.fields['assign-start']}
        onChange={(event) => {
          setStartDate(event.target.value);
        }}
      />
    </FormSheet>
  );
}
