import { ScrollView } from 'react-native';

interface Props {
  children: React.ReactNode;
}

/**
 * A dialog grows with what is inside it and scrolls only once it runs out of
 * room. Fixing a height instead leaves a short form floating in empty space.
 */
export const CustomOverlayBody = ({ children }: Props) => (
  <ScrollView
    showsVerticalScrollIndicator={false}
    contentContainerStyle={{ flexGrow: 0 }}
  >
    {children}
  </ScrollView>
);
