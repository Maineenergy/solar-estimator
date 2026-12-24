import { useRef } from 'react';
import { useCalculator } from '@/context/CalculatorContext';
import { BRAND } from '@/lib/calculator-config';
import { getUtilityRate } from '@/lib/estimate';
import type { LeadEvent } from '@/lib/lead-steps';
import { furthest, saveLead } from '@/lib/save-lead';
import type { CalculatorData } from '@/types/calculator';
import PriceChangesStep from './steps/PriceChangesStep';

/** Saves what people do on the price page. The page itself is steps/PriceChangesStep.tsx. */
export default function PriceChanges() {
  const { data, updateData, setStep } = useCalculator();
  const leaving = useRef(false);

  const save = async (event: LeadEvent, news: Partial<CalculatorData>, retry = false) => {
    const { ok } = await saveLead(event, { ...data, ...news }, retry);
    if (ok) updateData({ ...news, leadSaved: true, furthestStep: furthest(data.furthestStep, event) });
    return ok;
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
      requested={data.visitDay && data.visitTime ? { day: data.visitDay, time: data.visitTime } : null}
      phone={BRAND.phone}
      materials={data.materialsChoice}
      canText={data.textConsent}
      // No calendar is connected yet, so a visit is a request that someone has to confirm
      bookingIsStandIn
      showStandInNote={process.env.SITE_ENV !== 'production'}
      onBack={goBack}
      onPickMaterials={(materialsChoice) => {
        updateData({ materialsChoice });
        void save('materials_chosen', { materialsChoice }, true);
      }}
      onRequestVisit={(visitDay, visitTime) => save('visit_requested', { visitDay, visitTime })}
      onSendEstimate={() => save('estimate_requested', {})}
    />
  );
}
