import { useCalculator } from '@/context/CalculatorContext';

/** Hidden from people. Bots fill it in, and the server then ignores the form. */
export default function HiddenField() {
  const { data, updateData } = useCalculator();
  return (
    <input
      type="text" name="website" value={data.website} onChange={(e) => updateData({ website: e.target.value })}
      tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden"
    />
  );
}
