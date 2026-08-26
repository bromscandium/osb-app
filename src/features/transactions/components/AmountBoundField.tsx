import { useState } from 'react';

import { Input } from '@/components/ui/Input';
import { parseAmountInput } from '@/lib/money';

interface Props {
  placeholder: string;
  value: number | null;
  onChange: (value: number | null) => void;
}

const shown = (value: number | null): string =>
  value === null ? '' : String(value);

export const AmountBoundField = ({ placeholder, value, onChange }: Props) => {
  const [typed, setTyped] = useState(() => shown(value));

  const settled = parseAmountInput(typed);
  const text = settled === value ? typed : shown(value);

  return (
    <Input
      keyboardType="numeric"
      placeholder={placeholder}
      value={text}
      onChangeText={(next) => {
        setTyped(next);
        onChange(parseAmountInput(next));
      }}
    />
  );
};
