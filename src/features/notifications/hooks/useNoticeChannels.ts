import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { openChannels } from '@/lib/notify/local';
import { channelList } from '@/features/notifications/domain/channels';

export const useNoticeChannels = (ready: boolean): void => {
  const { t, i18n } = useTranslation();

  useEffect(() => {
    if (!ready) return;

    const setups = channelList.map((entry) => ({
      id: entry.id,
      name: t(entry.labelKey),
      description: t(entry.hintKey),
      loudness: entry.loudness,
    }));

    const open = () => {
      void openChannels(setups);
    };

    open();

    const woke = AppState.addEventListener('change', (next) => {
      if (next === 'active') open();
    });

    return () => woke.remove();
  }, [ready, t, i18n.language]);
};
