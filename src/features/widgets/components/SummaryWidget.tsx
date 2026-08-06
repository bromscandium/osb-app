import { FlexWidget, TextWidget } from 'react-native-android-widget';

import type { ColorProp } from 'react-native-android-widget';

import type { WidgetSnapshot } from '../domain/snapshot';

interface Props {
  snapshot: WidgetSnapshot;
  labels: { balance: string; today: string; month: string };
  format: (value: number) => string;
  colors: { background: ColorProp; foreground: ColorProp; muted: ColorProp };
}

export const SummaryWidget = ({ snapshot, labels, format, colors }: Props) => (
  <FlexWidget
    style={{
      height: 'match_parent',
      width: 'match_parent',
      flexDirection: 'column',
      justifyContent: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: colors.background,
      borderRadius: 24,
    }}
    clickAction="OPEN_APP"
  >
    <TextWidget
      text={labels.balance}
      style={{ fontSize: 12, color: colors.muted }}
    />
    <TextWidget
      text={format(snapshot.balance)}
      style={{ fontSize: 24, fontWeight: 'bold', color: colors.foreground }}
    />

    <FlexWidget style={{ flexDirection: 'row', marginTop: 10 }}>
      <FlexWidget style={{ flexDirection: 'column', marginRight: 20 }}>
        <TextWidget
          text={labels.today}
          style={{ fontSize: 11, color: colors.muted }}
        />
        <TextWidget
          text={format(snapshot.spentToday)}
          style={{ fontSize: 14, color: colors.foreground }}
        />
      </FlexWidget>

      <FlexWidget style={{ flexDirection: 'column' }}>
        <TextWidget
          text={labels.month}
          style={{ fontSize: 11, color: colors.muted }}
        />
        <TextWidget
          text={format(snapshot.spentThisMonth)}
          style={{ fontSize: 14, color: colors.foreground }}
        />
      </FlexWidget>
    </FlexWidget>
  </FlexWidget>
);
