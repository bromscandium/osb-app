import { useQuery } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect } from 'react';
import { AppState, Linking } from 'react-native';

export const noticePermissionKey = ['notifications', 'permission'];

export interface NoticePermission {
  granted: boolean | undefined;
  ask: () => Promise<void>;
}

export const useNoticePermission = (): NoticePermission => {
  const { data, refetch } = useQuery({
    queryKey: noticePermissionKey,
    queryFn: async () => (await Notifications.getPermissionsAsync()).granted,
  });

  useEffect(() => {
    const woke = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refetch();
    });

    return () => woke.remove();
  }, [refetch]);

  const ask = useCallback(async () => {
    const held = await Notifications.requestPermissionsAsync();

    if (!held.granted && !held.canAskAgain) await Linking.openSettings();

    await refetch();
  }, [refetch]);

  return { granted: data, ask };
};
