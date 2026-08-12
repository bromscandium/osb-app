import { View } from 'react-native';

import { Loader } from '@/components/feedback/Loader';

interface Props {
  visible: boolean;
}

export const ListFooterLoader = ({ visible }: Props) =>
  visible ? (
    <View className="items-center py-4">
      <Loader size={28} />
    </View>
  ) : null;
