import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { secretRules } from '@/features/security/domain/secret-rules';
import type { SecretKind } from '@/features/security/domain/policy';
import { useTheme } from '@/lib/theme';

interface Props {
  kind: SecretKind;
  minimum: number;
  secret: string;
}

export const SecretRules = ({ kind, minimum, secret }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View className="gap-1">
      {secretRules(kind, minimum, secret).map((rule) => (
        <View key={rule.key} className="flex-row items-center gap-2">
          <Icon
            name={rule.met ? 'CircleCheck' : 'Circle'}
            size={16}
            color={rule.met ? theme.income : theme.mutedForeground}
          />
          <Text variant="caption" className="flex-1">
            {t(rule.key, { count: minimum })}
          </Text>
        </View>
      ))}
    </View>
  );
};
