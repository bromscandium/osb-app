import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { ModelSheet } from '@/features/ai/components/ModelSheet';
import { useTheme } from '@/lib/theme';
import { READY, readReady, setChoice } from '@/features/ai/domain/choice';
import { aiVendors } from '@/lib/ai/registry';

export const VendorSection = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const theme = useTheme();
  const [tuning, setTuning] = useState<string | null>(null);

  const { data: state } = useQuery({ queryKey: READY, queryFn: readReady });

  const chosen = state?.kind === 'noVendor' ? null : (state?.choice ?? null);

  const refresh = () => void queryClient.invalidateQueries({ queryKey: READY });

  const choose = (vendorId: string) => {
    void setChoice(vendorId).then(refresh);
  };

  const tuned = aiVendors.find((vendor) => vendor.id === tuning) ?? null;

  return (
    <>
      <Section title={t('ai.model')}>
        {aiVendors.map((vendor, at) => {
          const picked = chosen?.vendor.id === vendor.id;

          return (
            <View key={vendor.id}>
              <SelectRow
                name={vendor.displayName}
                subtitle={picked ? chosen.model : null}
                selected={picked}
                divided={at < aiVendors.length - 1}
                action={
                  vendor.id === 'gemini' ? (
                    <IconButton
                      icon="Settings"
                      label={t('ai.model')}
                      tone={theme.mutedForeground}
                      onPress={() => setTuning(vendor.id)}
                    />
                  ) : null
                }
                onPress={() => choose(vendor.id)}
              />
            </View>
          );
        })}
      </Section>

      {state?.kind === 'noKey' ? (
        <Section title={t('ai.needsKey')}>
          <Button
            variant="outline"
            label={t('settings.apiKeys')}
            onPress={() => router.push('/api-keys')}
          />
        </Section>
      ) : null}

      {tuned ? (
        <ModelSheet
          vendor={tuned}
          visible={tuning !== null}
          onClose={() => setTuning(null)}
          onSaved={refresh}
        />
      ) : null}
    </>
  );
};
