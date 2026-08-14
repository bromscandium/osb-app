import { View } from 'react-native';

import { Switch } from '@/components/ui/Switch';
import { Text } from '@/components/ui/Text';
import { noticeChannels, type NoticeChannel } from '../domain/kinds';

interface Props {
  label: string;
  hint: string;
  values: Record<NoticeChannel, boolean>;
  disabled?: Partial<Record<NoticeChannel, boolean>>;
  onChange: (channel: NoticeChannel, value: boolean) => void;
}

const COLUMN = 'w-20 items-center';

export const NoticeHeadings = ({ labels }: { labels: string[] }) => (
  <View className="flex-row items-end gap-2 pb-1">
    <View className="flex-1" />

    {labels.map((label) => (
      <View key={label} className={COLUMN}>
        <Text
          variant="caption"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          className="w-full text-center"
        >
          {label}
        </Text>
      </View>
    ))}
  </View>
);

export const NoticeRow = ({
  label,
  hint,
  values,
  disabled = {},
  onChange,
}: Props) => (
  <View className="flex-row items-center gap-2 py-2">
    <View className="flex-1">
      <Text variant="label">{label}</Text>
      <Text variant="caption">{hint}</Text>
    </View>

    {noticeChannels.map((channel) => (
      <View key={channel} className={COLUMN}>
        <Switch
          value={values[channel]}
          disabled={disabled[channel] ?? false}
          onValueChange={(value) => onChange(channel, value)}
        />
      </View>
    ))}
  </View>
);
