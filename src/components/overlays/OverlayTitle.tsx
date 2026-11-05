import { View } from 'react-native';

interface Props {
  children?: React.ReactNode;
  action?: React.ReactNode;
}

export const OverlayTitle = ({ action }: Props) =>
  action ? <View className="mb-3 flex-row justify-end">{action}</View> : null;
