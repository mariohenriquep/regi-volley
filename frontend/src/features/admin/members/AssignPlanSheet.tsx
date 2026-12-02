import { useState } from 'react';
import { SelectField } from '@/components/form/SelectField';
import { useLisbonToday } from '@/lib/useLisbonToday';
import { usePlans } from '../setup/plans/usePlans';
import { priceText, termsText } from '../setup/plans/model';
import { FormSheet } from '../setup/FormSheet';
import { useFormProblems } from '../setup/useFormProblems';
import { useAssignPlan } from '../payments/usePayments';
import { DateField } from '@/components/form/DateField';
import { t } from '@/i18n';

/** Read when rendering, so the error summary follows the active language. */
const labels = () => ({
  'assign-plan': t.memberPlans.plan,
  'assign-start': t.memberPlans.startsOn,
});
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
    if (!chosen) missing['assign-plan'] = t.memberPlans.choose;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) missing['assign-start'] = t.memberPlans.enterStart;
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
      title={t.memberPlans.sheetTitle(memberName)}
      description={t.memberPlans.sheetBody}
      submitLabel={t.memberPlans.assign}
      pendingLabel={t.memberPlans.pending}
      pending={assign.isPending}
      problems={problems}
      labels={labels()}
      onSubmit={submit}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <SelectField
        id="assign-plan"
        label={t.memberPlans.plan}
        value={planId}
        disabled={plans.isPending}
        hint={
          plans.isPending
            ? t.memberPlans.loadingPlans
            : options.length === 0
              ? t.memberPlans.noPlans
              : chosen
                ? [termsText(chosen), priceText(chosen)].filter(Boolean).join(' · ')
                : undefined
        }
        error={problems?.fields['assign-plan']}
        onChange={(event) => {
          setPlanId(event.target.value);
        }}
      >
        <option value="">{t.memberPlans.choose}</option>
        {options.map((plan) => (
          <option key={plan.id} value={plan.id}>
            {plan.name}
          </option>
        ))}
      </SelectField>
      <DateField
        id="assign-start"
        label={t.memberPlans.startsOn}
        required
        value={startDate}
        error={problems?.fields['assign-start']}
        onChange={setStartDate}
      />
    </FormSheet>
  );
}
