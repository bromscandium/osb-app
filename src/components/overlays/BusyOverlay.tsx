import { Modal, View } from 'react-native';

import { Loader } from '@/components/feedback/Loader';

interface Props {
  visible: boolean;
}

export const BusyOverlay = ({ visible }: Props) => (
  <Modal
    visible={visible}
    transparent
    statusBarTranslucent
    animationType="fade"
  >
    <View className="flex-1 items-center justify-center bg-background/80">
      <Loader size={56} />
    </View>
  </Modal>
);
