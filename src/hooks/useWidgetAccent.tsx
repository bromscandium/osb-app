import { useEffect } from 'react';
import {
  requestWidgetUpdate,
  type ColorProp,
} from 'react-native-android-widget';

import { ON_ACCENT, widgetAccent } from '@/features/widgets/domain/accent';
import { QuickAddWidget } from '@/features/widgets/components/QuickAddWidget';
import { DEEP_LINKS } from '@/config/links';
import { useAppearanceStore } from '@/store/appearance';

/**
 * A widget only redraws when Android asks it to, and a "+" that never changes
 * has nothing to ask about. Picking a new accent has to push the new colour
 * out, or the old one stays until the widget is placed again.
 */
export const useWidgetAccent = (): void => {
  const accent = useAppearanceStore((state) => state.accent);
  const hue = useAppearanceStore((state) => state.customHue);
  const saturation = useAppearanceStore((state) => state.customSaturation);
  const lightness = useAppearanceStore((state) => state.customLightness);

  useEffect(() => {
    void widgetAccent().then((colour) =>
      requestWidgetUpdate({
        widgetName: 'QuickAdd',
        renderWidget: () => (
          <QuickAddWidget
            accent={colour as ColorProp}
            onAccent={ON_ACCENT}
            uri={DEEP_LINKS.newTransaction}
          />
        ),
      }),
    );
  }, [accent, hue, saturation, lightness]);
};
