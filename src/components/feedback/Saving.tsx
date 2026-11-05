import { Modal, View } from 'react-native';

import { Loader } from '@/components/feedback/Loader';
import { useLockUi } from '@/store/lock-ui';

interface Props {
  visible: boolean;
}

export const Saving = ({ visible }: Props) => {
  const away = useLockUi((state) => state.locked);

  return (
    <Modal
      visible={visible && !away}
      transparent
      statusBarTranslucent
      animationType="fade"
    >
      <View className="flex-1 items-center justify-center bg-black/40">
        <Loader size={48} />
      </View>
    </Modal>
  );
};
