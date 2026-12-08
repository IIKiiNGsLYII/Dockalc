import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { cancellationRefund, commissionSplit, midTermChange, payPlans } from '@/lib/insuranceMath';
import { type DateFormat, addDays, todayIso } from '@/lib/dateMath';
import { Field, ResultCard, ResultRow, SaveButton, SubTabs, fmtDate, fmtUsd, num } from './financeParts';

type Tool = 'cancel' | 'change' | 'commission' | 'plans';

interface Props {
  onLogHistory: (expression: string, result: string, note?: string) => void;
  playClick?: (type?: 'num' | 'op' | 'fn' | 'equal' | 'clear') => void;
  dateFormat?: DateFormat;
}

export function InsuranceTools({ onLogHistory, playClick, dateFormat }: Props) {
  const today = todayIso();
  const [tool, setTool] = useState<Tool>('cancel');
  const [premium, setPremium] = useState('1200');
  const [effective, setEffective] = useState(addDays(today, -120));
  const [expiration, setExpiration] = useState(addDays(addDays(today, -120), 365));
  const [actionDate, setActionDate] = useState(today);
  const [penalty, setPenalty] = useState('0');
  const [newPremium, setNewPremium] = useState('1450');
  const [commissionPct, setCommissionPct] = useState('15');
  const [producerPct, setProducerPct] = useState('40');
  const [fee, setFee] = useState('0');

  const save = (expr: string, result: string, note: string) => {
    playClick?.('equal');
    onLogHistory(expr, result, note);
  };

  const p = num(premium);
  const cancel = cancellationRefund(p, effective, expiration, actionDate, num(penalty));
  const change = midTermChange(p, num(newPremium), effective, expiration, actionDate);
  const split = commissionSplit(p, num(commissionPct), num(producerPct));
  const plans = payPlans(p, num(fee));

  const policyFields = (dateLabel: string) => (
    <>
      <Field label="Effective date" type="date" value={effective} onChange={setEffective} dateFormat={dateFormat} />
      <Field label="Expiration date" type="date" value={expiration} onChange={setExpiration} dateFormat={dateFormat} />
      <Field label={dateLabel} type="date" value={actionDate} onChange={setActionDate} dateFormat={dateFormat} />
    </>
  );

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-border/40">
        <div className="flex items-center gap-1.5 min-w-0">
          <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
          <span className="font-bold text-xs sm:text-sm">Insurance Premium Tools</span>
        </div>
        {tool === 'cancel' && (
          <SaveButton
            onClick={() =>
              save(
                `${fmtUsd(p)} × ${cancel.daysRemaining}/${cancel.termDays} days${num(penalty) ? ` − ${num(penalty)}% short-rate` : ''}`,
                fmtUsd(cancel.refund),
                `Cancellation refund ${fmtDate(actionDate)}`,
              )
            }
          />
        )}
        {tool === 'change' && (
          <SaveButton
            onClick={() =>
              save(
                `(${fmtUsd(num(newPremium))} − ${fmtUsd(p)}) × ${change.daysRemaining}/${change.termDays} days`,
                fmtUsd(change.adjustment),
                `${change.adjustment >= 0 ? 'Additional' : 'Return'} premium ${fmtDate(actionDate)}`,
              )
            }
          />
        )}
        {tool === 'commission' && (
          <SaveButton
            onClick={() =>
              save(`${fmtUsd(p)} × ${num(commissionPct)}% × ${num(producerPct)}%`, fmtUsd(split.producer), `Producer share of ${fmtUsd(split.commission)} commission`)
            }
          />
        )}
        {tool === 'plans' && (
          <SaveButton onClick={() => save(`${fmtUsd(p)} ÷ 12${num(fee) ? ` + ${fmtUsd(num(fee))} fee` : ''}`, fmtUsd(plans.monthly), 'Monthly installment')} />
        )}
      </div>

      <SubTabs<Tool>
        tabs={[
          { id: 'cancel', label: 'Cancellation' },
          { id: 'change', label: 'Mid-Term Change' },
          { id: 'commission', label: 'Commission' },
          { id: 'plans', label: 'Pay Plans' },
        ]}
        active={tool}
        onChange={(t) => {
          playClick?.('fn');
          setTool(t);
        }}
      />

      {tool === 'cancel' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <Field label="Term premium ($)" value={premium} onChange={setPremium} step="10" />
            {policyFields('Cancel date')}
            <Field label="Short-rate penalty (%)" value={penalty} onChange={setPenalty} step="1" hint="0 = pro-rata. 10 = 90% of pro-rata." />
          </div>
          <ResultCard>
            <ResultRow label="Policy term" value={`${cancel.termDays} days`} />
            <ResultRow label="Days in force / unused" value={`${cancel.daysUsed} / ${cancel.daysRemaining}`} />
            <ResultRow label="Pro-rata refund" value={fmtUsd(cancel.proRataRefund)} />
            {cancel.penaltyAmount > 0 && <ResultRow label={`Short-rate penalty (${num(penalty)}%)`} value={`− ${fmtUsd(cancel.penaltyAmount)}`} />}
            <ResultRow label="Earned premium" value={fmtUsd(cancel.earnedPremium)} />
            <ResultRow label="Return premium" value={fmtUsd(cancel.refund)} strong />
          </ResultCard>
          <p className="text-[10px] text-muted-foreground">Pro-rata by default. Enter a short-rate penalty to take that % off the refund.</p>
        </>
      )}

      {tool === 'change' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <Field label="Current annual premium ($)" value={premium} onChange={setPremium} step="10" />
            <Field label="New annual premium ($)" value={newPremium} onChange={setNewPremium} step="10" />
            {policyFields('Change date')}
          </div>
          <ResultCard>
            <ResultRow label="Days remaining" value={`${change.daysRemaining} of ${change.termDays}`} />
            <ResultRow label="Annual difference" value={fmtUsd(num(newPremium) - p)} />
            <ResultRow
              label={change.adjustment >= 0 ? 'Additional premium due' : 'Return premium'}
              value={fmtUsd(Math.abs(change.adjustment))}
              strong
            />
          </ResultCard>
        </>
      )}

      {tool === 'commission' && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Premium ($)" value={premium} onChange={setPremium} step="10" />
            <Field label="Commission (%)" value={commissionPct} onChange={setCommissionPct} step="0.5" />
            <Field label="Producer share (%)" value={producerPct} onChange={setProducerPct} step="5" />
          </div>
          <ResultCard>
            <ResultRow label="Total commission" value={fmtUsd(split.commission)} />
            <ResultRow label="Agency keeps" value={fmtUsd(split.agency)} />
            <ResultRow label="Producer gets" value={fmtUsd(split.producer)} strong />
          </ResultCard>
        </>
      )}

      {tool === 'plans' && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Annual premium ($)" value={premium} onChange={setPremium} step="10" />
            {/* Typing a monthly amount converts it back to annual */}
            <Field label="or Monthly ($)" value={Math.round((p / 12) * 100) / 100} onChange={(v) => setPremium(String(Math.round(num(v) * 12 * 100) / 100))} step="1" />
            <Field label="Fee per installment ($)" value={fee} onChange={setFee} step="1" />
          </div>
          <ResultCard>
            <ResultRow label="Paid in full" value={fmtUsd(plans.annual)} />
            <ResultRow label="Semi-annual (×2)" value={fmtUsd(plans.semiAnnual)} />
            <ResultRow label="Quarterly (×4)" value={fmtUsd(plans.quarterly)} />
            <ResultRow label="Monthly (×12)" value={fmtUsd(plans.monthly)} strong />
            <ResultRow label="Monthly plan total for the year" value={fmtUsd(plans.totalMonthlyCost)} />
          </ResultCard>
        </>
      )}
    </div>
  );
}
