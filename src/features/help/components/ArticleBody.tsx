import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { blocksIn } from '@/features/help/domain/markdown';
import { lit } from '@/features/help/domain/search';

interface Props {
  source: string;
  marking?: string;
}

export const Marked = ({
  text,
  marking,
}: {
  text: string;
  marking: string;
}) => (
  <>
    {lit(text, marking).map((piece, at) =>
      piece.lit ? (
        <Text key={at} tone="primary">
          {piece.text}
        </Text>
      ) : (
        <Text key={at}>{piece.text}</Text>
      ),
    )}
  </>
);

export const ArticleBody = ({ source, marking = '' }: Props) => (
  <View className="gap-3">
    {blocksIn(source).map((block, at) => {
      if (block.kind === 'heading') {
        return (
          <Text key={at} variant="label" className="pt-2">
            <Marked text={block.text} marking={marking} />
          </Text>
        );
      }

      if (block.kind === 'bullet') {
        return (
          <View key={at} className="flex-row gap-2">
            <Text>{'•'}</Text>
            <Text className="flex-1">
              <Marked text={block.text} marking={marking} />
            </Text>
          </View>
        );
      }

      return (
        <Text key={at}>
          <Marked text={block.text} marking={marking} />
        </Text>
      );
    })}
  </View>
);
