import type {
  ColorProp,
  WidgetTaskHandlerProps,
} from 'react-native-android-widget';

import { DEEP_LINKS } from '@/config/links';
import { getLockSettings } from '@/features/security/domain/lock';
import { ON_ACCENT, widgetAccent } from '../domain/accent';
import { QuickAddWidget } from './QuickAddWidget';

export const widgetTaskHandler = async (props: WidgetTaskHandlerProps) => {
  const [lock, accent] = await Promise.all([getLockSettings(), widgetAccent()]);

  const locked = lock.lockEnabled && lock.hasSecret && lock.widgetLock;

  props.renderWidget(
    <QuickAddWidget
      accent={accent as ColorProp}
      onAccent={ON_ACCENT}
      uri={locked ? DEEP_LINKS.app : DEEP_LINKS.newTransaction}
    />,
  );
};
