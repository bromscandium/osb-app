import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Collapsible } from '@/components/motion/Collapsible';
import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { READY, readReady, setChoice } from '@/features/ai/domain/choice';
import { aiVendors } from '@/lib/ai/registry';

export const VendorSection = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: state } = useQuery({ queryKey: READY, queryFn: readReady });

  const chosen = state?.kind === 'noVendor' ? null : (state?.choice ?? null);

  const choose = (vendorId: string, model: string) => {
    void setChoice(vendorId, model).then(() =>
      queryClient.invalidateQueries({ queryKey: READY }),
    );
  };

  return (
    <>
      <Section title={t('ai.vendor')} hint={t('ai.vendorHint')}>
        {aiVendors.map((vendor) => {
          const picked = chosen?.vendor.id === vendor.id;

          return (
            <View key={vendor.id}>
              <SelectRow
                name={vendor.displayName}
                subtitle={picked ? chosen.model : (vendor.models[0] ?? '')}
                selected={picked}
                onPress={() => choose(vendor.id, vendor.models[0] ?? '')}
              />

              <Collapsible open={picked && vendor.models.length > 1}>
                <View className="pl-4">
                  {vendor.models.map((model) => (
                    <SelectRow
                      key={model}
                      name={model}
                      selected={picked && chosen.model === model}
                      onPress={() => choose(vendor.id, model)}
                    />
                  ))}
                </View>
              </Collapsible>
            </View>
          );
        })}
      </Section>

      {state?.kind === 'noKey' || state?.kind === 'locked' ? (
        <Section
          title={t(
            state.kind === 'locked' ? 'security.keysLocked' : 'ai.needsKey',
          )}
        >
          <Text variant="caption">{t('ai.needsKeyHint')}</Text>
          <Button
            variant="outline"
            label={t('settings.apiKeys')}
            onPress={() => router.push('/api-keys')}
          />
        </Section>
      ) : null}
    </>
  );
};
