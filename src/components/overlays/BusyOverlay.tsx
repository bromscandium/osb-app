import { Modal, View } from 'react-native';

import { Loader } from '@/components/feedback/Loader';
import { useLockUi } from '@/store/lock-ui';

interface Props {
  visible: boolean;
}

export const BusyOverlay = ({ visible }: Props) => {
  const away = useLockUi((state) => state.locked);

  return (
    <Modal
      visible={visible && !away}
      transparent
      statusBarTranslucent
      animationType="fade"
    >
      <View className="flex-1 items-center justify-center bg-background/80">
        <Loader size={56} />
      </View>
    </Modal>
  );
};
