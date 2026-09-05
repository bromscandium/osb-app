import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useToast } from '@/components/overlays/Toast';
import { presentNotice, type Notice } from '@/lib/notify/local';
import { useNoticePrefs } from '@/features/notifications/hooks/useNoticePrefs';
import type { NoticeKind } from '@/features/notifications/domain/kinds';
import { channelFor } from '@/features/notifications/domain/channels';

type Notify = (kind: NoticeKind, notice: Notice) => void;

const NoticeContext = createContext<Notify>(() => undefined);

export const useNotify = (): Notify => useContext(NoticeContext);

interface Props {
  children: React.ReactNode;
}

export const NoticeProvider = ({ children }: Props) => {
  const toast = useToast();
  const { prefs } = useNoticePrefs();
  const state = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      state.current = next;
    });

    return () => subscription.remove();
  }, []);

  const notify = useCallback<Notify>(
    (kind, notice) => {
      if (state.current === 'active') {
        if (prefs[kind].inApp) toast(notice.body, 'info');
        return;
      }

      if (prefs[kind].system) void presentNotice(notice, channelFor(kind));
    },
    [toast, prefs],
  );

  return (
    <NoticeContext.Provider value={notify}>{children}</NoticeContext.Provider>
  );
};
