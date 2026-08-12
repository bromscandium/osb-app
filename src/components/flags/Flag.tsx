import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { flagFor } from './flags';

interface Props {
  language: string;
  size?: number;
}

export const Flag = ({ language, size = 30 }: Props) => {
  const svg = flagFor(language);

  if (!svg) {
    return (
      <View
        className="items-center justify-center rounded-full bg-muted"
        style={{ width: size, height: size }}
      >
        <Text variant="caption">{language.toUpperCase()}</Text>
      </View>
    );
  }

  return <SvgXml xml={svg} width={size} height={size} />;
};
