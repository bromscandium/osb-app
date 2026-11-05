import { View } from 'react-native';

import { Loader } from '@/components/feedback/Loader';

export const LoadingState = () => (
  <View className="flex-1 items-center justify-center">
    <Loader size={40} />
  </View>
);
