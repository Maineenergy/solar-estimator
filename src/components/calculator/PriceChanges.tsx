import { useRef } from 'react';
import { useCalculator } from '@/context/CalculatorContext';
import { BRAND } from '@/lib/calculator-config';
import { getUtilityRate } from '@/lib/estimate';
import type { LeadEvent } from '@/lib/lead-steps';
import { furthest, saveLead } from '@/lib/save-lead';
import { maineDay, maineTime, VisitChoice } from '@/lib/visit-times';
import type { CalculatorData } from '@/types/calculator';
import PriceChangesStep from './steps/PriceChangesStep';

/** Saves what people do on the price page. The page itself is steps/PriceChangesStep.tsx. */
export default function PriceChanges() {
  const { data, updateData, setStep } = useCalculator();
  const leaving = useRef(false);
  /** What's known now. A slow save can finish after another one has moved them further. */
  const now = useRef(data);
  now.current = data;

  const save = async (event: LeadEvent, news: Partial<CalculatorData>, retry = false) => {
    const { ok } = await saveLead(event, { ...now.current, ...news }, retry);
    if (ok) updateData({ ...news, leadSaved: true, furthestStep: furthest(now.current.furthestStep, event) });
    return ok;
  };

  const chooseVisit = async (choice: VisitChoice) => {
    const picked = 'visitStart' in choice
      ? { visitStart: choice.visitStart, visitDay: maineDay(choice.visitStart), visitTime: maineTime(choice.visitStart) }
      : { ...choice, visitStart: '' };
    const { ok, visit } = await saveLead('visit_requested', { ...now.current, ...picked });
    if (visit === 'taken') return visit;
    if (!ok) return 'failed';
    const visitStatus = visit ?? 'requested';
    updateData({ ...picked, visitStatus, leadSaved: true, furthestStep: furthest(now.current.furthestStep, 'visit_requested') });
    return visitStatus;
  };

  // A second quick tap must not step back past the estimate and off the site
  const goBack = () => {
    if (leaving.current) return;
    leaving.current = true;
    if (window.history.state?.simPage === 'price-changes') window.history.back();
    else setStep('results');
  };

  return (
    <PriceChangesStep
      utility={getUtilityRate(data.utility, data.zip).label}
      firstName={data.firstName}
      usedOwnRoof={data.roof !== null}
      visit={data.visitDay && data.visitTime ? { day: data.visitDay, time: data.visitTime, status: data.visitStatus || 'requested' } : null}
      phone={BRAND.phone}
      materials={data.materialsChoice}
      canText={data.textConsent}
      testNote={process.env.SITE_ENV !== 'production'}
      onBack={goBack}
      onPickMaterials={(materialsChoice) => {
        updateData({ materialsChoice });
        void save('materials_chosen', { materialsChoice }, true);
      }}
      onChooseVisit={chooseVisit}
      onSendEstimate={() => save('estimate_requested', {})}
    />
  );
}
