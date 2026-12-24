import { useCalculator } from '@/context/CalculatorContext';
import { BRAND } from '@/lib/calculator-config';
import { getUtilityRate } from '@/lib/estimate';
import type { LeadEvent } from '@/lib/lead-steps';
import { furthest, saveLead } from '@/lib/save-lead';
import PriceChangesStep from './steps/PriceChangesStep';

/** Saves what people do on the price page. The page itself is steps/PriceChangesStep.tsx. */
export default function PriceChanges() {
  const { data, updateData } = useCalculator();

  const save = (event: LeadEvent, extra: Record<string, unknown>, retry = false) => {
    updateData({ furthestStep: furthest(data.furthestStep, event) });
    return saveLead(event, data, extra, retry).then(({ ok }) => ok);
  };

  return (
    <PriceChangesStep
      utility={getUtilityRate(data.utility, data.zip).label}
      firstName={data.firstName}
      phone={BRAND.phone}
      materials={data.materialsChoice}
      canText={data.textConsent}
      // No calendar is connected yet, so a visit is a request that someone has to confirm
      bookingIsStandIn
      showStandInNote={process.env.SITE_ENV !== 'production'}
      onBack={() => window.history.back()}
      onPickMaterials={(materialsChoice) => {
        updateData({ materialsChoice });
        void save('materials_chosen', { materialsChoice }, true);
      }}
      onRequestVisit={(visitDay, visitTime) => save('visit_requested', { visitDay, visitTime })}
      onSendEstimate={() => save('estimate_requested', {})}
    />
  );
}
