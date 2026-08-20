import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { blocksIn, spansIn, type Block } from '@/features/help/domain/markdown';

interface Props {
  source: string;
}

const Rich = ({ text }: { text: string }) => (
  <>
    {spansIn(text).map((span, at) =>
      span.strong ? (
        <Text key={at} variant="label">
          {span.text}
        </Text>
      ) : (
        span.text
      ),
    )}
  </>
);

const Line = ({ block }: { block: Block }) => {
  if (block.kind === 'divider') {
    return <View className="my-2 h-px bg-border" />;
  }

  if (block.kind === 'heading') {
    return (
      <Text variant="heading" className="pt-3">
        {block.text}
      </Text>
    );
  }

  if (block.kind === 'subheading') {
    return (
      <Text variant="label" tone="primary" className="pt-2">
        {block.text}
      </Text>
    );
  }

  if (block.kind === 'quote') {
    return (
      <View className="flex-row gap-3 rounded-lg bg-muted p-3">
        <View className="w-1 rounded-full bg-primary" />
        <Text variant="caption" className="flex-1">
          <Rich text={block.text} />
        </Text>
      </View>
    );
  }

  if (block.kind === 'bullet') {
    return (
      <View className="flex-row gap-3 pl-1">
        <Text tone="primary">{'•'}</Text>
        <Text className="flex-1">
          <Rich text={block.text} />
        </Text>
      </View>
    );
  }

  if (block.kind === 'numbered') {
    return (
      <View className="flex-row gap-3 pl-1">
        <Text tone="primary" variant="label">
          {`${block.marker ?? ''}.`}
        </Text>
        <Text className="flex-1">
          <Rich text={block.text} />
        </Text>
      </View>
    );
  }

  return (
    <Text>
      <Rich text={block.text} />
    </Text>
  );
};

export const ArticleBody = ({ source }: Props) => (
  <View className="gap-3">
    {blocksIn(source).map((block, at) => (
      <Line key={at} block={block} />
    ))}
  </View>
);
