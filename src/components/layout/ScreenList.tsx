import { FlatList, SectionList } from 'react-native';

import { useFloatingChrome } from '@/components/layout/FloatingChrome';
import { SPACE } from '@/config/spacing';

type FlatProps<Item> = React.ComponentProps<typeof FlatList<Item>>;
type SectionProps<Item, Section> = React.ComponentProps<
  typeof SectionList<Item, Section>
>;

const inset = { paddingHorizontal: SPACE.screenX };

export const ScreenList = <Item,>(props: FlatProps<Item>) => {
  const chrome = useFloatingChrome();

  return (
    <FlatList
      showsVerticalScrollIndicator={false}
      {...props}
      style={[{ marginBottom: chrome }, props.style]}
      contentContainerStyle={[inset, props.contentContainerStyle]}
    />
  );
};

export const ScreenSectionList = <Item, Section>(
  props: SectionProps<Item, Section>,
) => {
  const chrome = useFloatingChrome();

  return (
    <SectionList
      showsVerticalScrollIndicator={false}
      stickySectionHeadersEnabled
      {...props}
      style={[{ marginBottom: chrome }, props.style]}
      contentContainerStyle={[inset, props.contentContainerStyle]}
    />
  );
};
