import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { ColorProp } from 'react-native-android-widget';

interface Props {
  accent: ColorProp;
  onAccent: ColorProp;
  uri: string;
}

const DIAMETER = 56;

export const AssistantWidget = ({ accent, onAccent, uri }: Props) => (
  <FlexWidget
    style={{
      height: 'match_parent',
      width: 'match_parent',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#00000000',
    }}
    clickAction="OPEN_URI"
    clickActionData={{ uri }}
  >
    <FlexWidget
      style={{
        height: DIAMETER,
        width: DIAMETER,
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: accent,
        borderRadius: DIAMETER / 2,
      }}
    >
      <TextWidget
        text="AI"
        style={{ fontSize: 22, fontWeight: 'bold', color: onAccent }}
      />
    </FlexWidget>
  </FlexWidget>
);
