import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { blocksIn } from '@/features/help/domain/markdown';

interface Props {
  source: string;
}

export const ArticleBody = ({ source }: Props) => (
  <View className="gap-3">
    {blocksIn(source).map((block, at) => {
      if (block.kind === 'heading') {
        return (
          <Text key={at} variant="label" className="pt-2">
            {block.text}
          </Text>
        );
      }

      if (block.kind === 'bullet') {
        return (
          <View key={at} className="flex-row gap-2">
            <Text>{'•'}</Text>
            <Text className="flex-1">{block.text}</Text>
          </View>
        );
      }

      return <Text key={at}>{block.text}</Text>;
    })}
  </View>
);
