import { FlashList, type FlashListProps } from '@shopify/flash-list';
import {
  isValidElement,
  useMemo,
  type ComponentType,
  type ReactElement,
} from 'react';
import { FlatList, View } from 'react-native';

import { useFloatingChrome } from '@/components/layout/FloatingChrome';
import { SPACE } from '@/config/spacing';

const inset = { paddingHorizontal: SPACE.screenX };

const padded = (
  part: ComponentType | ReactElement | null | undefined,
): ReactElement | undefined => {
  if (!part) return undefined;

  const Part = part as ComponentType;

  return <View style={inset}>{isValidElement(part) ? part : <Part />}</View>;
};

export const ScreenList = <Item,>(props: FlashListProps<Item>) => {
  const chrome = useFloatingChrome();

  return (
    <FlashList
      showsVerticalScrollIndicator={false}
      {...props}
      style={{ marginBottom: chrome, ...props.style }}
      contentContainerStyle={{ ...inset, ...props.contentContainerStyle }}
    />
  );
};

type FlatProps<Item> = React.ComponentProps<typeof FlatList<Item>>;

export const ScreenFlatList = <Item,>(props: FlatProps<Item>) => {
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

type SectionShape<Item> = { readonly data: readonly Item[] };

type Entry<Item, Section> =
  | { kind: 'header'; section: Section; sectionIndex: number }
  | { kind: 'row'; item: Item; index: number; section: Section };

type SectionItem<Section> =
  Section extends SectionShape<infer Item> ? Item : never;

type SectionListProps<
  Section extends SectionShape<unknown>,
  Item = SectionItem<Section>,
> = Omit<
  FlashListProps<Entry<Item, Section>>,
  'data' | 'renderItem' | 'keyExtractor' | 'getItemType' | 'stickyHeaderIndices'
> & {
  sections: readonly Section[];
  renderItem: (info: {
    item: Item;
    index: number;
    section: Section;
  }) => ReactElement | null;
  renderSectionHeader?: (info: { section: Section }) => ReactElement | null;
  keyExtractor: (item: Item, index: number) => string;
  stickySectionHeadersEnabled?: boolean;
};

const flatten = <Item, Section extends SectionShape<Item>>(
  sections: readonly Section[],
) => {
  const entries: Entry<Item, Section>[] = [];
  const headers: number[] = [];

  sections.forEach((section, sectionIndex) => {
    headers.push(entries.length);
    entries.push({ kind: 'header', section, sectionIndex });
    section.data.forEach((item, index) => {
      entries.push({ kind: 'row', item, index, section });
    });
  });

  return { entries, headers };
};

export const ScreenSectionList = <Section extends SectionShape<unknown>>({
  sections,
  renderItem,
  renderSectionHeader,
  keyExtractor,
  stickySectionHeadersEnabled = true,
  ...rest
}: SectionListProps<Section>) => {
  type Item = SectionItem<Section>;
  const { entries, headers } = useMemo(
    () =>
      flatten<Item, Section & SectionShape<Item>>(
        sections as readonly (Section & SectionShape<Item>)[],
      ),
    [sections],
  );

  return (
    <ScreenList<Entry<Item, Section>>
      {...rest}
      contentContainerStyle={{
        ...rest.contentContainerStyle,
        paddingHorizontal: 0,
      }}
      ListHeaderComponent={padded(rest.ListHeaderComponent)}
      ListFooterComponent={padded(rest.ListFooterComponent)}
      data={entries}
      stickyHeaderIndices={
        stickySectionHeadersEnabled && renderSectionHeader ? headers : undefined
      }
      getItemType={(entry) => entry.kind}
      keyExtractor={(entry) =>
        entry.kind === 'header'
          ? `section:${String(entry.sectionIndex)}`
          : keyExtractor(entry.item, entry.index)
      }
      renderItem={({ item: entry }) =>
        entry.kind === 'header' ? (
          <View className="bg-background" style={inset}>
            {renderSectionHeader?.({ section: entry.section }) ?? null}
          </View>
        ) : (
          <View style={inset}>
            {renderItem({
              item: entry.item,
              index: entry.index,
              section: entry.section,
            })}
          </View>
        )
      }
    />
  );
};
