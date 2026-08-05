import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { ColorProp } from 'react-native-android-widget';

interface Props {
  accent: ColorProp;
  onAccent: ColorProp;
  uri: string;
}

export const QuickAddWidget = ({ accent, onAccent, uri }: Props) => (
  <FlexWidget
    style={{
      height: 'match_parent',
      width: 'match_parent',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: accent,
      borderRadius: 28,
    }}
    clickAction="OPEN_URI"
    clickActionData={{ uri }}
  >
    <TextWidget
      text="+"
      style={{ fontSize: 34, fontWeight: 'bold', color: onAccent }}
    />
  </FlexWidget>
);
