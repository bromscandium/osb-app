import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useLiveQuery } from '@/lib/db/live';

import { Icon } from '@/components/icons/Icon';
import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import {
  ACCESS_LABELS,
  connectableNow,
  institutions,
  type Institution,
} from '@/features/banks/domain/institutions';
import { connectionListQuery } from '@/lib/db/repositories/connections';
import { useTheme } from '@/lib/theme';

interface Props {
  onChoose: (institution: Institution) => void;
}

export const InstitutionList = ({ onChoose }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { data: held } = useLiveQuery(connectionListQuery());

  const connected = new Set((held ?? []).map((row) => row.institutionId));
  const open = institutions.filter(connectableNow);

  return (
    <Section
      title={t('connections.institutions')}
      hint={t('connections.institutionsHint')}
    >
      {open.map((institution) => (
        <View key={institution.id}>
          <SelectRow
            name={institution.name}
            subtitle={t(ACCESS_LABELS[institution.access])}
            trailing={
              connected.has(institution.id)
                ? t('connections.connected')
                : t('connections.add')
            }
            leading={
              <Icon name={institution.icon} size={18} color={theme.primary} />
            }
            onPress={() => onChoose(institution)}
          />
        </View>
      ))}
    </Section>
  );
};
