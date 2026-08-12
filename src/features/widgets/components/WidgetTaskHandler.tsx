import type {
  ColorProp,
  WidgetTaskHandlerProps,
} from 'react-native-android-widget';

import { DEEP_LINKS } from '@/config/links';
import { ON_ACCENT, widgetAccent } from '../domain/accent';
import { QuickAddWidget } from './QuickAddWidget';

export const widgetTaskHandler = async (props: WidgetTaskHandlerProps) => {
  const accent = await widgetAccent();

  props.renderWidget(
    <QuickAddWidget
      accent={accent as ColorProp}
      onAccent={ON_ACCENT}
      uri={DEEP_LINKS.newTransaction}
    />,
  );
};
