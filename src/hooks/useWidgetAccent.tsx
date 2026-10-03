import { useEffect } from 'react';
import { AppState } from 'react-native';
import {
  requestWidgetUpdate,
  type ColorProp,
} from 'react-native-android-widget';

import { ON_ACCENT } from '@/features/widgets/domain/accent';
import { accentPairFor } from '@/lib/theme/build';
import { QuickAddWidget } from '@/features/widgets/components/QuickAddWidget';
import { quickAddLink } from '@/config/links';
import { widgetPass } from '@/features/security/domain/lock';
import { useAppearanceStore } from '@/store/appearance';

export const useWidgetAccent = (ready: boolean): void => {
  const accent = useAppearanceStore((state) => state.accent);
  const hue = useAppearanceStore((state) => state.customHue);
  const saturation = useAppearanceStore((state) => state.customSaturation);
  const lightness = useAppearanceStore((state) => state.customLightness);

  useEffect(() => {
    if (!ready) return;

    const draw = () => {
      const colour = accentPairFor(
        accent,
        'dark',
        hue,
        saturation,
        lightness,
      ).accent;

      void widgetPass().then((pass) =>
        requestWidgetUpdate({
          widgetName: 'QuickAdd',
          renderWidget: () => (
            <QuickAddWidget
              accent={colour as ColorProp}
              onAccent={ON_ACCENT}
              uri={quickAddLink(pass)}
            />
          ),
        }),
      );
    };

    draw();

    const watch = AppState.addEventListener('change', (state) => {
      if (state === 'active') draw();
    });

    return () => watch.remove();
  }, [ready, accent, hue, saturation, lightness]);
};
