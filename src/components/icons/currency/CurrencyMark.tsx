import { Icon } from '@/components/icons/Icon';
import { CurrencyGlyph } from './CurrencyGlyph';
import { isCurrencyIcon, MARK_BY_CURRENCY } from './marks';

interface Props {
  code: string;
  size?: number;
  color: string;
}

export const CurrencyMark = ({ code, size = 18, color }: Props) => {
  const name = code ? (MARK_BY_CURRENCY[code.toUpperCase()] ?? null) : null;

  if (!isCurrencyIcon(name))
    return <Icon name="Banknote" size={size} color={color} />;

  return <CurrencyGlyph name={name} size={size} color={color} />;
};
