import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Text } from '@/components/ui/Text';
import { AccessNote } from '@/features/banks/components/AccessNote';
import { ConnectOverlay } from '@/features/banks/components/ConnectOverlay';
import { InstitutionList } from '@/features/banks/components/InstitutionList';
import {
  connectableNow,
  type Institution,
} from '@/features/banks/domain/institutions';

export const ConnectPanel = () => {
  const { t } = useTranslation();
  const router = useRouter();

  const [chosen, setChosen] = useState<Institution | null>(null);
  const [note, setNote] = useState<Institution | null>(null);

  return (
    <Stack>
      <InstitutionList
        onChoose={(institution) => {
          if (connectableNow(institution)) setChosen(institution);
          else setNote(institution);
        }}
      />

      <Section title={t('connections.banksTitle')}>
        <Text variant="caption">{t('connections.manageHint')}</Text>
      </Section>

      <ConnectOverlay
        institution={chosen}
        onClose={() => setChosen(null)}
        onConnected={() => router.push('/banks')}
      />

      <AccessNote institution={note} onClose={() => setNote(null)} />
    </Stack>
  );
};
