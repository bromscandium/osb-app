import {
  createContext,
  useContext,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  FlatList,
  ScrollView,
  type FlatListProps,
  type ScrollViewInstance,
  type ScrollViewProps,
} from 'react-native';

type Scrollable = ScrollViewInstance | FlatList<unknown>;

export const SheetScrollContext =
  createContext<RefObject<Scrollable | null> | null>(null);

export const SheetScrollView = (props: ScrollViewProps) => {
  const ref = useContext(
    SheetScrollContext,
  ) as RefObject<ScrollViewInstance | null> | null;

  return <ScrollView ref={ref} nestedScrollEnabled {...props} />;
};

export const SheetFlatList = <Item,>(props: FlatListProps<Item>) => {
  const ref = useContext(
    SheetScrollContext,
  ) as RefObject<FlatList<Item> | null> | null;

  return <FlatList ref={ref} nestedScrollEnabled {...props} />;
};

const ScrollContext = (
  ScrollView as unknown as { Context: React.Context<unknown> }
).Context;

export const FreshScrollContext = ({ children }: { children: ReactNode }) => (
  <ScrollContext.Provider value={null}>{children}</ScrollContext.Provider>
);
