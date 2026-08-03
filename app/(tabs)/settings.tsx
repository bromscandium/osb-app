import Constants from 'expo-constants';
import {
  Bot,
  Database,
  Globe,
  Info,
  Landmark,
  type LucideIcon,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/lib/theme';

interface RowProps {
  icon: LucideIcon;
  label: string;
  value?: string;
}

const Row = ({ icon: Icon, label, value }: RowProps) => {
  const theme = useTheme();

  return (
    <View className="flex-row items-center gap-3 py-3">
      <Icon color={theme.mutedForeground} size={20} strokeWidth={1.75} />
      <Text className="flex-1">{label}</Text>
      {value ? <Text variant="caption">{value}</Text> : null}
    </View>
  );
};

const SettingsScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen title={t('settings.title')}>
      <ScrollView contentContainerClassName="gap-4 px-4 pb-8">
        <Card>
          <Text variant="label" tone="muted">
            {t('settings.general')}
          </Text>
          <Row icon={Globe} label={t('settings.language')} />
        </Card>

        <Card>
          <Text variant="label" tone="muted">
            {t('settings.data')}
          </Text>
          <Row icon={Database} label={t('settings.backup')} />
          <Row icon={Landmark} label={t('settings.connections')} />
        </Card>

        <Card>
          <Text variant="label" tone="muted">
            {t('settings.ai')}
          </Text>
          <Row icon={Bot} label={t('settings.aiKey')} />
          <Text variant="caption">{t('settings.aiKeyHint')}</Text>
        </Card>

        <Card>
          <Text variant="label" tone="muted">
            {t('settings.about')}
          </Text>
          <Row
            icon={Info}
            label={t('settings.version')}
            value={Constants.expoConfig?.version ?? '0.1.0'}
          />
        </Card>
      </ScrollView>
    </Screen>
  );
};

export default SettingsScreen;
