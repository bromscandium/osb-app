import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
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
  const [open, setOpen] = useState<Photo | null>(null);

  return (
    <View className="gap-2">
      <Modal
        visible={open !== null}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setOpen(null)}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={() => setOpen(null)}
          className="flex-1 bg-black/70 p-8"
        >
          {open ? (
            <Image
              source={{ uri: open.uri }}
              contentFit="contain"
              style={{ flex: 1, marginVertical: 48 }}
            />
          ) : null}
        </Pressable>
      </Modal>

      {photos.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            {photos.map((photo) => (
              <View key={photo.id}>
                <Pressable
                  accessibilityRole="imagebutton"
                  onPress={() => setOpen(photo)}
                  className="active:opacity-70"
                >
                  <Image
                    source={{ uri: photo.uri }}
                    cachePolicy="memory"
                    contentFit="cover"
                    style={{ width: TILE, height: TILE, borderRadius: 8 }}
                  />
                </Pressable>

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
