import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SlideIn } from '@/components/motion/SlideIn';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { HelpCard } from '@/features/help/components/HelpCard';
import { HELP_SECTIONS } from '@/features/help/domain/articles';

const HelpSectionsScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <DrawerScreen scroll title={t('settings.faq')}>
      <SlideIn>
        <View className="flex-row flex-wrap gap-3">
          {HELP_SECTIONS.map((section) => (
            <View key={section.id} className="w-[47%]">
              <HelpCard
                section={section}
                onPress={() => router.push(`/faq/${section.id}`)}
              />
            </View>
          ))}
        </View>
      </SlideIn>
    </DrawerScreen>
  );
};

export default HelpSectionsScreen;
