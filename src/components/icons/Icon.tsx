import type { LucideProps } from 'lucide-react-native';
import { createElement } from 'react';

import { useUiScale } from '@/hooks/useSquare';

import { ICONS } from './registry';
import { CurrencyGlyph } from './currency/CurrencyGlyph';
import { isCurrencyIcon } from './currency/marks';
import type { IconName } from './names';

interface Props extends LucideProps {
  name: IconName;
}

const FALLBACK = 'Shapes' as const;

export const Icon = ({ name, size, ...rest }: Props) => {
  const scale = useUiScale();
  const props = {
    ...rest,
    size: typeof size === 'number' ? Math.round(size * scale) : size,
  };

  if (isCurrencyIcon(name)) {
    return (
      <CurrencyGlyph
        name={name}
        size={typeof props.size === 'number' ? props.size : undefined}
        color={typeof props.color === 'string' ? props.color : 'currentColor'}
      />
    );
  }

  return createElement(ICONS[name] ?? ICONS[FALLBACK], props);
};
