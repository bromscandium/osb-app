import { useQuery } from '@tanstack/react-query';

import { Screen } from '@/components/layout/Screen';
import { ChatModeButton } from '@/features/ai/components/ChatModePicker';
import { ChatPanel } from '@/features/ai/components/ChatPanel';
import { READY, readReady } from '@/features/ai/domain/choice';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';

const AiScreen = () => {
  const { data: readiness } = useQuery({ queryKey: READY, queryFn: readReady });

  useFolderChrome(<ChatModeButton ready={readiness?.kind === 'ready'} />);

  return (
    <Screen padded={false} edges={{ top: false, bottom: false }}>
      <ChatPanel />
    </Screen>
  );
};

export default AiScreen;
