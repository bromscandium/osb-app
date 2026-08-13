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

type Notify = (notice: Notice) => void;

const NoticeContext = createContext<Notify>(() => undefined);

export const useNotify = (): Notify => useContext(NoticeContext);

interface Props {
  children: React.ReactNode;
}

/**
 * One way to tell a person something, which picks its own channel: a toast
 * while they are looking at the app, a notification when they are not. Two
 * separate paths drifted apart, and a warning nobody sees is not a warning.
 */
export const NoticeProvider = ({ children }: Props) => {
  const toast = useToast();
  const state = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      state.current = next;
    });

    return () => subscription.remove();
  }, []);

  const notify = useCallback<Notify>(
    (notice) => {
      if (state.current === 'active') {
        toast(notice.body, 'info');
        return;
      }

      void presentNotice(notice);
    },
    [toast],
  );

  return (
    <NoticeContext.Provider value={notify}>{children}</NoticeContext.Provider>
  );
};
