import { ScrollView } from 'react-native';

interface Props {
  children: React.ReactNode;
}

export const OverlayBody = ({ children }: Props) => (
  <ScrollView
    showsVerticalScrollIndicator={false}
    contentContainerStyle={{ flexGrow: 0 }}
  >
    {children}
  </ScrollView>
);
