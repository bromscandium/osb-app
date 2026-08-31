import { Modal, View } from 'react-native';

import { Loader } from '@/components/feedback/Loader';

interface Props {
  visible: boolean;
}

export const Saving = ({ visible }: Props) => (
  <Modal
    visible={visible}
    transparent
    statusBarTranslucent
    animationType="fade"
  >
    <View className="flex-1 items-center justify-center bg-black/40">
      <Loader size={48} />
    </View>
  </Modal>
);
