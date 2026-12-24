'use client';

import { useState } from 'react';
import { useCalculator } from '@/context/CalculatorContext';
import { furthest, saveLead } from '@/lib/save-lead';
import ProgressBar from '../ProgressBar';
import HiddenField from '../HiddenField';
import StepNav from '../StepNav';

export default function EmailStep() {
  const { data, updateData, setStep } = useCalculator();
  const [error, setError] = useState<string>('');

  const validate = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!data.email.trim()) {
      setError('Email address is required');
      return false;
    }
    if (!emailRegex.test(data.email.trim())) {
      setError('Please enter a valid email address');
      return false;
    }
    setError('');
    return true;
  };

  const handleNext = () => {
    if (!validate()) return;
    // Saved now, so someone who stops at the phone number isn't lost
    void saveLead('email_given', data, {}, true);
    updateData({ furthestStep: furthest(data.furthestStep, 'email_given') });
    setStep('phone');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleNext();
  };

  return (
    <div className="step-enter">
      <h2 className="step-title">What is your email address?</h2>

      <ProgressBar currentStep="email" allComplete />

      <div className="mt-2">
        <input
          type="email"
          placeholder="Email address"
          value={data.email}
          onChange={(e) => {
            updateData({ email: e.target.value });
            if (error) setError('');
          }}
          onKeyDown={handleKeyDown}
          className={`input-field ${error ? 'ring-2 ring-red-400' : ''}`}
          autoFocus
          autoComplete="email"
        />
        {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
      </div>

      <HiddenField />

      <StepNav showBack={false} onNext={handleNext} />

      <p className="mt-4 text-xs leading-relaxed text-gray-500">
        We save your estimate from here. See our{' '}
        <a href="/privacy" target="_blank" className="underline">Privacy Policy</a>.
      </p>
    </div>
  );
}
