import { Pressable, View } from 'react-native';

import { Choice } from '@/components/ui/Choice';
import { Text } from '@/components/ui/Text';
import { noticeChannels, type NoticeChannel } from '../domain/kinds';

interface Props {
  label: string;
  values: Record<NoticeChannel, boolean>;
  disabled?: Partial<Record<NoticeChannel, boolean>>;
  onChange: (channel: NoticeChannel, value: boolean) => void;
}

const COLUMN = 'flex-1 items-center';
const LEAD = { flex: 3 } as const;

export const NoticeHeadings = ({
  title,
  labels,
}: {
  title: string;
  labels: string[];
}) => (
  <View className="flex-row items-end gap-2 pb-1">
    <Text variant="label" style={LEAD}>
      {title}
    </Text>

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
  values,
  disabled = {},
  onChange,
}: Props) => (
  <View className="flex-row items-center gap-2 py-2">
    <View style={LEAD}>
      <Text variant="label">{label}</Text>
    </View>

    {noticeChannels.map((channel) => {
      const off = disabled[channel] ?? false;

      return (
        <Pressable
          key={channel}
          accessibilityRole="checkbox"
          accessibilityLabel={label}
          accessibilityState={{ checked: values[channel], disabled: off }}
          disabled={off}
          onPress={() => onChange(channel, !values[channel])}
          className={`${COLUMN} py-1 active:opacity-70`}
        >
          <Choice checked={values[channel]} disabled={off} />
        </Pressable>
      );
    })}
  </View>
);
