import type { LucideProps } from 'lucide-react-native';
import { createElement } from 'react';

import { ICONS } from './registry';
import type { IconName } from './names';

interface Props extends LucideProps {
  name: IconName;
}

const FALLBACK: IconName = 'Shapes';

export const Icon = ({ name, ...props }: Props) =>
  createElement(ICONS[name] ?? ICONS[FALLBACK], props);
