'use client';

import { useCalculator } from '@/context/CalculatorContext';
import ProgressBar from '../ProgressBar';
import RoofPicture from '../RoofPicture';
import StepNav from '../StepNav';

const ROOF_OPTIONS = [
  { id: 'Metal', label: 'Metal' },
  { id: 'Shingles', label: 'Asphalt shingles' },
  { id: 'Concrete tiles', label: 'Concrete tiles' },
  { id: 'Clay or terracotta', label: 'Clay or terracotta' },
  { id: 'Ground mount', label: 'Ground mount' },
  { id: 'Other', label: 'Other' },
];

export default function RoofTypeStep() {
  const { data, updateData, setStep, goBack } = useCalculator();

  const handleSelect = (val: string) => {
    updateData({ roofType: val as any });
    setTimeout(() => setStep('roof-repairs'), 150);
  };

  return (
    <div className="step-enter">
      <h2 className="step-title">Select your roof type</h2>
      <ProgressBar currentStep="roof-type" />

      <div className="grid grid-cols-3 gap-3 mt-2">
        {ROOF_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleSelect(opt.id)}
            className={`flex flex-col items-center border-2 rounded-xl overflow-hidden cursor-pointer
                        transition-all duration-150 hover:border-blue-400
                        ${data.roofType === opt.id ? 'border-blue-400' : 'border-gray-200'}`}
          >
            <div className="w-full h-20 overflow-hidden">
              <RoofPicture roofType={opt.id} />
            </div>
            <span className="text-xs font-semibold text-gray-700 py-2 px-1 text-center leading-tight">
              {opt.label}
            </span>
          </button>
        ))}
      </div>

      <StepNav onBack={goBack} onNext={() => setStep('roof-repairs')} nextDisabled={!data.roofType} />
    </div>
  );
}
