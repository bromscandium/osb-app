import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import { Pressable, ScrollView, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

export interface Photo {
  id: string;
  uri: string;
}

interface Props {
  photos: readonly Photo[];
  onRemove: (photo: Photo) => void;
}

const TILE = 84;

export const AttachmentStrip = ({ photos, onRemove }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View className="gap-2">
      <Text variant="label">{t('transactions.attachments')}</Text>

      {photos.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            {photos.map((photo) => (
              <View key={photo.id}>
                <Image
                  source={{ uri: photo.uri }}
                  cachePolicy="memory"
                  contentFit="cover"
                  style={{ width: TILE, height: TILE, borderRadius: 8 }}
                />

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('transactions.removePhoto')}
                  onPress={() => onRemove(photo)}
                  className="absolute right-1 top-1 h-7 w-7 items-center justify-center rounded-full bg-black/60 active:opacity-70"
                >
                  <Icon name="Trash2" size={14} color={theme.destructive} />
                </Pressable>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : null}
    </View>
  );
};
