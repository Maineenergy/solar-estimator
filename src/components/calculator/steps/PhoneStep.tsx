'use client';

import { useState } from 'react';
import { useCalculator } from '@/context/CalculatorContext';
import { CONSENT_TEXT } from '@/lib/calculator-config';
import { isUsPhone } from '@/lib/lead-steps';
import { furthest, saveLead } from '@/lib/save-lead';
import HiddenField from '../HiddenField';
import ProgressBar from '../ProgressBar';
import StepNav from '../StepNav';

function formatPhone(value: string): string {
  // Autofill often adds a leading 1 or +1
  const digits = value.replace(/\D/g, '').replace(/^1/, '').slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export default function PhoneStep() {
  const { data, updateData, setStep } = useCalculator();
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (loading) return;
    if (!isUsPhone(data.phone.replace(/\D/g, ''))) {
      setError('Please enter a valid 10-digit phone number');
      return;
    }
    setError('');
    setLoading(true);

    const consentAt = data.textConsent ? new Date().toISOString() : '';
    const { ok, roof } = await saveLead('phone_given', { ...data, consentAt });
    const news = { roof, consentAt, furthestStep: furthest(data.furthestStep, 'phone_given') };
    updateData({ ...news, leadSaved: ok });
    // Don't keep them waiting. Try again behind the results page.
    if (!ok) {
      void saveLead('phone_given', { ...data, ...news }, true).then((again) => {
        if (again.ok) updateData({ leadSaved: true });
      });
    }
    setLoading(false);
    setStep('results');
  };

  return (
    <div className="step-enter">
      <h2 className="step-title">What is your phone number?</h2>

      <ProgressBar currentStep="phone" allComplete />

      <div className="mt-2">
        <input
          type="tel"
          placeholder="(555) 555-5555"
          aria-label="Phone number"
          value={data.phone}
          onChange={(e) => {
            updateData({ phone: formatPhone(e.target.value) });
            if (error) setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSubmit();
          }}
          className={`input-field ${error ? 'ring-2 ring-red-400' : ''}`}
          autoFocus
          autoComplete="tel"
          inputMode="tel"
        />
        {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
      </div>

      <HiddenField />

      <label className="flex items-start gap-3 mt-4 cursor-pointer">
        <input
          type="checkbox"
          checked={data.textConsent}
          onChange={(e) => updateData({ textConsent: e.target.checked })}
          className="mt-1 w-4 h-4 rounded accent-[#F97316] flex-shrink-0"
        />
        <span className="text-xs text-gray-600 leading-relaxed">{CONSENT_TEXT}</span>
      </label>

      <StepNav showBack={false} onNext={handleSubmit} nextLabel="See my estimate" loading={loading} />

      <p className="text-xs text-gray-500 leading-relaxed mt-4">
        See our{' '}
        <a href="/privacy" target="_blank" className="underline">Privacy Policy</a> and{' '}
        <a href="/terms" target="_blank" className="underline">Terms</a>.
      </p>
    </div>
  );
}
