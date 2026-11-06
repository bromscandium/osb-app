'use no memo';

import type {
  ColorProp,
  WidgetTaskHandlerProps,
} from 'react-native-android-widget';

import { quickAddLink } from '@/config/links';
import { widgetPass } from '@/features/security/domain/lock';
import { openLedger } from '@/lib/db/client';
import { accentPairFor } from '@/lib/theme/build';
import { ON_ACCENT, widgetAccent } from '../domain/accent';
import { QuickAddWidget } from './QuickAddWidget';

const fallbackAccent = (): string =>
  accentPairFor('teal', 'dark', { hue: 0 }).accent;

const accentNow = async (): Promise<string> => {
  try {
    openLedger();

    return await widgetAccent();
  } catch {
    return fallbackAccent();
  }
};

export const widgetTaskHandler = async (props: WidgetTaskHandlerProps) => {
  const [accent, pass] = await Promise.all([accentNow(), widgetPass()]);

  props.renderWidget(
    <QuickAddWidget
      accent={accent as ColorProp}
      onAccent={ON_ACCENT}
      uri={quickAddLink(pass)}
    />,
  );
};
