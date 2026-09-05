import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { openChannels } from '@/lib/notify/local';
import { channelList } from '@/features/notifications/domain/channels';

export const useNoticeChannels = (ready: boolean): void => {
  const { t, i18n } = useTranslation();

  useEffect(() => {
    if (!ready) return;

    void openChannels(
      channelList.map((entry) => ({
        id: entry.id,
        name: t(entry.labelKey),
        description: t(entry.hintKey),
        loudness: entry.loudness,
      })),
    );
  }, [ready, t, i18n.language]);
};
