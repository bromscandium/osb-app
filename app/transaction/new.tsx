import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

const NewTransactionScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Screen title={t('transactions.new')}>
      <View className="flex-1 justify-end gap-3 px-4 pb-8">
        <Text variant="caption">{t('transactions.emptyHint')}</Text>
        <Button
          variant="outline"
          label={t('common.cancel')}
          onPress={() => router.back()}
        />
      </View>
    </Screen>
  );
};

export default NewTransactionScreen;
