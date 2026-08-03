import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { Text } from '@/components/ui/text';

const TransactionDetailScreen = () => {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <Screen title={t('transactions.edit')}>
      <View className="px-4">
        <Text variant="caption">{id}</Text>
      </View>
    </Screen>
  );
};

export default TransactionDetailScreen;
