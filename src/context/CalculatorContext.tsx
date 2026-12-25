'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CalculatorData, CalculatorStep } from '@/types/calculator';
import { rememberAdClick } from '@/lib/ad-click';
import { startTracking, Step, trackStep } from '@/lib/track';

interface CalculatorContextValue {
  step: CalculatorStep;
  data: CalculatorData;
  mapCenter: { lat: number; lng: number } | null;
  setStep: (step: CalculatorStep) => void;
  updateData: (updates: Partial<CalculatorData>) => void;
  setMapCenter: (center: { lat: number; lng: number }) => void;
  goBack: () => void;
}

const defaultData: CalculatorData = {
  zip: '',
  utility: '',
  utilityLabel: '',
  monthlyBill: 200,
  address: '',
  lat: 0,
  lng: 0,
  buildingType: '',
  ownership: '',
  hasSolar: '',
  homeType: '',
  systemType: '',
  roofType: '',
  roofRepairs: '',
  firstName: '',
  lastName: '',
  isOwner: true,
  email: '',
  phone: '',
  textConsent: false,
  consentAt: '',
  leadId: '',
  furthestStep: '',
  website: '',
  materialsChoice: '',
  visitDay: '',
  visitTime: '',
  visitStart: '',
  visitStatus: '',
  leadSaved: false,
  roof: null,
};

// Step history for back navigation
const STEP_ORDER: CalculatorStep[] = [
  'landing',
  'loading',
  'utility',
  'bill',
  'address',
  'marker',
  'building-type',
  'ownership',
  'has-solar',
  'home-type',
  'system-type',
  'roof-type',
  'roof-repairs',
  'name',
  'email',
  'phone',
  'phone_otp',
  'results',
  'price-changes',
];

/** What reaching each page tells the ad tag. Later steps are reported when the lead is saved. */
const PAGE_REACHED: Partial<Record<CalculatorStep, Step>> = {
  loading: 'calculator_started',
  address: 'bill_entered',
  'building-type': 'address_confirmed',
  name: 'contact_started',
  results: 'results_viewed',
};

/** randomUUID needs https, so older or odd setups get a plain random number */
const newId = () => window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const SAVED = 'sim-visit';

/** Where they were before a refresh. A fresh visit, like a new ad click, starts over. */
function afterRefresh(): { step: CalculatorStep; data: CalculatorData } | null {
  try {
    const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    if (visit?.type !== 'reload' && visit?.type !== 'back_forward') return null;
    const saved = JSON.parse(sessionStorage.getItem(SAVED) || 'null');
    return saved?.data?.leadId && STEP_ORDER.includes(saved.step) ? saved : null;
  } catch {
    return null;
  }
}

const CalculatorContext = createContext<CalculatorContextValue | null>(null);

export function CalculatorProvider({ children }: { children: React.ReactNode }) {
  const [step, setStepState] = useState<CalculatorStep>('landing');
  const [data, setData] = useState<CalculatorData>(defaultData);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    rememberAdClick();
    startTracking();
    const saved = afterRefresh();
    if (saved) {
      setData({ ...defaultData, ...saved.data });
      setStepState(saved.step);
    } else {
      setData((prev) => ({ ...prev, leadId: newId() }));
    }
  }, []);

  // Kept in this tab only, so a refresh doesn't lose their answers. It's gone when the tab closes.
  useEffect(() => {
    if (step === 'landing' || step === 'loading') return;
    try {
      sessionStorage.setItem(SAVED, JSON.stringify({ step, data }));
    } catch {
      // Storage can be blocked. A refresh then starts over.
    }
  }, [step, data]);

  useEffect(() => {
    const reached = PAGE_REACHED[step];
    if (reached) trackStep(reached);
  }, [step]);

  // The price page gets its own spot in the browser's history, so the back button returns to the estimate
  useEffect(() => {
    const onBackOrForward = (event: PopStateEvent) => {
      const forward = event.state?.simPage === 'price-changes';
      setStepState((current) => {
        if (forward && current === 'results') return 'price-changes';
        return !forward && current === 'price-changes' ? 'results' : current;
      });
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onBackOrForward);
    return () => window.removeEventListener('popstate', onBackOrForward);
  }, []);

  const setStep = useCallback((newStep: CalculatorStep) => {
    if (newStep === 'price-changes') window.history.pushState({ simPage: newStep }, '');
    setStepState(newStep);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  }, []);

  const updateData = useCallback((updates: Partial<CalculatorData>) => {
    setData((prev) => ({ ...prev, ...updates }));
  }, []);

  const goBack = useCallback(() => {
    const currentIndex = STEP_ORDER.indexOf(step);
    if (currentIndex > 0) {
      const prevStep = STEP_ORDER[currentIndex - 1];
      if (prevStep === 'loading') {
        setStepState(STEP_ORDER[currentIndex - 2] || 'landing');
      } else { setStepState(prevStep); }
    }
  }, [step]);

  return (<CalculatorContext.Provider value={{ step, data, mapCenter, setStep, updateData, setMapCenter, goBack }}>{children}</CalculatorContext.Provider>);
}

export function useCalculator() {
  const ctx = useContext(CalculatorContext);
  if (!ctx) throw new Error('useCalculator must be used within CalculatorProvider');
  return ctx;
}
