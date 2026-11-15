import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { openChannels } from '@/lib/notify/local';
import { channelList } from '@/features/notifications/domain/channels';

const TRIES = 5;
const WAIT_MS = 1500;

export const useNoticeChannels = (ready: boolean): void => {
  const { t, i18n } = useTranslation();

  useEffect(() => {
    if (!ready) return;

    const setups = channelList.map((entry) => ({
      id: entry.id,
      name: t(entry.labelKey),
      description: t(entry.hintKey),
      loudness: entry.loudness,
      sound: entry.sound,
    }));

    let live = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const open = (left: number): void => {
      void openChannels(setups).then((done) => {
        if (!live || done || left <= 1) return;

        timer = setTimeout(() => open(left - 1), WAIT_MS);
      });
    };

    open(TRIES);

    const woke = AppState.addEventListener('change', (next) => {
      if (next === 'active') open(1);
    });

    return () => {
      live = false;
      if (timer !== null) clearTimeout(timer);
      woke.remove();
    };
  }, [ready, t, i18n.language]);
};
