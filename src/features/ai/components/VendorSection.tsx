import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { readReady, setChoice } from '@/features/ai/domain/choice';
import { aiVendors } from '@/lib/ai/registry';

export const READY = ['ai', 'ready'];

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
        {aiVendors.map((vendor) => (
          <SelectRow
            key={vendor.id}
            name={vendor.displayName}
            subtitle={
              chosen?.vendor.id === vendor.id
                ? chosen.model
                : (vendor.models[0] ?? '')
            }
            selected={chosen?.vendor.id === vendor.id}
            onPress={() => choose(vendor.id, vendor.models[0] ?? '')}
          />
        ))}
      </Section>

      {chosen && chosen.vendor.models.length > 1 ? (
        <Section title={t('ai.model')} hint={t('ai.modelHint')}>
          {chosen.vendor.models.map((model) => (
            <SelectRow
              key={model}
              name={model}
              selected={chosen.model === model}
              onPress={() => choose(chosen.vendor.id, model)}
            />
          ))}
        </Section>
      ) : null}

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
