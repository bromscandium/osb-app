import { Image } from 'expo-image';
import { View } from 'react-native';

import { PHONE_RING } from '@/components/rows/EntityBadge';
import { phoneIconReady, phoneIconUri } from '@/lib/phone-icons';

import { Icon } from '@/components/icons/Icon';
import { asIconName, type IconName } from '@/components/icons/names';
import { useUiScale } from '@/hooks/useSquare';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/domain/entity-colors';

export interface BadgeSide {
  name: string;
  icon: string | null;
  color: string | null;
}

interface Props {
  from: BadgeSide;
  to: BadgeSide;
  fallback: IconName;
  size?: number;
}

const SEAM = 1;
const SEAM_COLOR = '#FFFFFF80';

const tintOf = (side: BadgeSide): string =>
  isEntityColor(side.color) ? side.color : colorForName(side.name);

export const PairBadge = ({ from, to, fallback, size: base = 32 }: Props) => {
  const size = Math.round(base * useUiScale());
  const half = size / 2;
  const glyph = base * 0.44;

  const side = (one: BadgeSide, left: boolean) => {
    const tint = tintOf(one);

    return (
      <View
        className="overflow-hidden"
        style={{ width: half, height: size, backgroundColor: `${tint}D0` }}
      >
        <View
          style={{
            width: size,
            height: size,
            marginLeft: left ? 0 : -half,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {phoneIconReady(one.icon) ? (
            <>
              <Image
                source={{ uri: phoneIconUri(one.icon ?? '') }}
                style={{ width: size, height: size }}
                accessibilityIgnoresInvertColors
              />
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: half,
                  borderWidth: PHONE_RING,
                  borderColor: tint,
                }}
              />
            </>
          ) : (
            <Icon
              name={asIconName(one.icon) ?? fallback}
              size={glyph}
              color="#FFFFFFE6"
              strokeWidth={2}
            />
          )}
        </View>
      </View>
    );
  };

  return (
    <View
      className="flex-row overflow-hidden rounded-full"
      style={{ width: size, height: size }}
    >
      {side(from, true)}
      {side(to, false)}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: half - SEAM / 2,
          top: 0,
          width: SEAM,
          height: size,
          backgroundColor: SEAM_COLOR,
        }}
      />
    </View>
  );
};
