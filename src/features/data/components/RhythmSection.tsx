import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Input } from '@/components/ui/Input';
import { Choice } from '@/components/ui/Choice';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import {
  clampEvery,
  RHYTHM_DEFAULT,
  RHYTHM_OFF,
  rhythmOff,
  rhythmUnits,
  type RhythmUnit,
} from '@/features/background/domain/jobs';
import { backupRhythm, setBackupRhythm } from '@/features/background/register';
import { useSquare } from '@/hooks/useSquare';

const KEY = ['background', 'rhythm'];

export const RhythmSection = () => {
  const { t } = useTranslation();
  const square = useSquare();
  const queryClient = useQueryClient();

  const { data } = useQuery({ queryKey: KEY, queryFn: backupRhythm });
  const [typed, setTyped] = useState<string | null>(null);

  const rhythm = data ?? RHYTHM_OFF;
  const on = !rhythmOff(rhythm);
  const unit = on ? rhythm.unit : RHYTHM_DEFAULT.unit;
  const shown = typed ?? String(on ? rhythm.every : RHYTHM_DEFAULT.every);

  const keep = (every: number, chosen: RhythmUnit) => {
    setTyped(null);
    void setBackupRhythm({ every, unit: chosen }).then(() =>
      queryClient.invalidateQueries({ queryKey: KEY }),
    );
  };

  const asEvery = (value: string, chosen: RhythmUnit): number => {
    const every = Math.floor(Number(value));

    return Number.isFinite(every) && every > 0
      ? clampEvery(every, chosen)
      : RHYTHM_DEFAULT.every;
  };

  return (
    <Section>
      <Stack gap="inline">
        <View className="flex-row items-center gap-3">
          <Text variant="label" className="flex-1">
            {t('backup.rhythmTitle')}
          </Text>

          <Press
            accessibilityRole="checkbox"
            accessibilityLabel={t('backup.rhythmTitle')}
            accessibilityState={{ checked: on }}
            onPress={() =>
              on
                ? keep(RHYTHM_OFF.every, unit)
                : keep(asEvery(shown, unit), unit)
            }
            className="items-center justify-center"
            style={square(36)}
          >
            <Choice checked={on} />
          </Press>
        </View>

        <View className="flex-row items-stretch gap-3">
          <View className="w-20">
            <Input
              style={{ height: undefined, flex: 1 }}
              value={shown}
              editable={on}
              keyboardType="number-pad"
              maxLength={3}
              onChangeText={setTyped}
              onBlur={() => keep(asEvery(typed ?? shown, unit), unit)}
            />
          </View>

          <View className="flex-1">
            <Segmented
              value={unit}
              onChange={(chosen) => {
                if (on) keep(asEvery(shown, chosen), chosen);
              }}
              options={rhythmUnits.map((value) => ({
                value,
                label: t(`backup.unit.${value}`),
              }))}
            />
          </View>
        </View>
      </Stack>
    </Section>
  );
};
