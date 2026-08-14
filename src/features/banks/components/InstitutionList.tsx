import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { Text } from '@/components/ui/Text';
import {
  ACCESS_LABELS,
  connectableNow,
  institutions,
  type Institution,
} from '@/features/banks/domain/institutions';
import { useTheme } from '@/lib/theme';

interface Props {
  onChoose: (institution: Institution) => void;
}

export const InstitutionList = ({ onChoose }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Section
      title={t('connections.institutions')}
      hint={t('connections.institutionsHint')}
    >
      {institutions.map((institution) => (
        <View key={institution.id}>
          <SelectRow
            name={institution.name}
            subtitle={t(ACCESS_LABELS[institution.access])}
            trailing={connectableNow(institution) ? t('connections.add') : null}
            leading={
              <Icon
                name={institution.icon}
                size={18}
                color={
                  connectableNow(institution)
                    ? theme.primary
                    : theme.mutedForeground
                }
              />
            }
            onPress={() => onChoose(institution)}
          />
        </View>
      ))}

      <Text variant="caption" className="pt-2">
        {t('connections.hintNotifications')}
      </Text>
    </Section>
  );
};
