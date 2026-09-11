import { router, usePathname } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { definitionFor, tabHref } from '@/config/tab-config';
import { cn } from '@/lib/cn';
import { useNavigationStore } from '@/store/navigation';

export const FolderChips = () => {
  const { t } = useTranslation();
  const here = usePathname();
  const visibleTabs = useNavigationStore((store) => store.visibleTabs);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="flex-row gap-2 pr-4"
    >
      {visibleTabs.map((name) => {
        const definition = definitionFor(name);
        if (!definition) return null;

        const href = tabHref(name);
        if (!href) return null;

        const active = here === href;

        return (
          <Press
            key={name}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => router.navigate(href)}
            className={cn(
              'h-9 justify-center rounded-full px-4',
              active ? 'bg-primary' : 'bg-secondary',
            )}
          >
            <Text
              variant="label"
              numberOfLines={1}
              tone={active ? 'onPrimary' : 'muted'}
            >
              {t(definition.labelKey)}
            </Text>
          </Press>
        );
      })}
    </ScrollView>
  );
};
