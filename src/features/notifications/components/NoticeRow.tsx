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

const COLUMN = 'items-center';
const LEAD = { width: '50%' } as const;
const SIDE = { width: '25%' } as const;

export const NoticeHeadings = ({
  title,
  labels,
}: {
  title: string;
  labels: string[];
}) => (
  <View className="flex-row items-end pb-1">
    <Text variant="label" style={LEAD}>
      {title}
    </Text>

    {labels.map((label) => (
      <View key={label} className={COLUMN} style={SIDE}>
        <Text
          variant="caption"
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
  <View className="flex-row items-center py-2">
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
          style={SIDE}
          className={`${COLUMN} py-1 active:opacity-70`}
        >
          <Choice checked={values[channel]} disabled={off} />
        </Pressable>
      );
    })}
  </View>
);
