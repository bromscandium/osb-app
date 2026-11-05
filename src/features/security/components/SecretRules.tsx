import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import type { SecretKind } from '@/features/security/domain/policy';

interface Props {
  kind: SecretKind;
  minimum: number;
}

export const SecretRules = ({ kind, minimum }: Props) => {
  const { t } = useTranslation();

  const rules = [
    t(kind === 'pin' ? 'security.rules.digits' : 'security.rules.anything'),
    t('security.errors.tooShort', { count: minimum }),
  ];

  return (
    <Card>
      <View className="gap-1">
        {rules.map((rule) => (
          <View key={rule} className="flex-row gap-2">
            <Text variant="caption">•</Text>
            <Text variant="caption" className="flex-1">
              {rule}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
};
