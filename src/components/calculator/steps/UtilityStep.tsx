'use client';

import { useCalculator } from '@/context/CalculatorContext';

interface Utility {
  id: string;
  name: string;
  short: string;
}

const UTILITIES: Utility[] = [
  { id: 'Central Maine Power', name: 'Central Maine Power', short: 'CMP' },
  { id: 'Versant Power', name: 'Versant Power', short: 'Versant' },
  { id: 'OTHER', name: 'Another utility', short: 'Other' },
];

export default function UtilityStep() {
  const { data, updateData, setStep, goBack } = useCalculator();

  const handleSelect = (id: string, name: string) => {
    updateData({ utility: id, utilityLabel: name });
    setStep('bill');
  };

  return (
    <div className="step-enter">
      <h2 className="step-title">Select your utility provider</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-2">
        {UTILITIES.map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() => handleSelect(u.id, u.name)}
            className={`flex flex-col items-center justify-center gap-3 border-2 rounded-xl p-5 cursor-pointer transition-all duration-150 hover:border-blue-400 hover:bg-blue-50 ${
              data.utility === u.id
                ? 'border-blue-400 bg-blue-50'
                : 'border-gray-200 bg-white'
            }`}
          >
            {/* Names only. CMP and Versant both require written permission to use their logos. */}
            <span className="h-12 flex items-center text-2xl font-black text-gray-800 text-center leading-tight">
              {u.short}
            </span>
            <span className="text-xs text-gray-600 text-center font-medium leading-tight">
              {u.name}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-xs text-gray-500 text-center">
        We aren&apos;t affiliated with CMP or Versant.
      </p>
      <div className="mt-6">
        <button type="button" onClick={goBack} className="btn-back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Back
        </button>
      </div>
    </div>
  );
}
