import { Modal, View } from 'react-native';

import { CustomLoader } from './CustomLoader';

interface Props {
  visible: boolean;
}

export const CustomBusyOverlay = ({ visible }: Props) => (
  <Modal
    visible={visible}
    transparent
    statusBarTranslucent
    animationType="fade"
  >
    <View className="flex-1 items-center justify-center bg-background/80">
      <CustomLoader size={56} />
    </View>
  </Modal>
);
