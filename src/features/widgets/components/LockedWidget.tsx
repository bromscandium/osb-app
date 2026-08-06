import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { ColorProp } from 'react-native-android-widget';

interface Props {
  label: string;
  hint: string;
  colors: { background: ColorProp; foreground: ColorProp; muted: ColorProp };
}

/**
 * A widget lives outside the lock, so it must not spend the balance it could
 * read. A phone face-up on a table shows nothing but the name.
 */
export const LockedWidget = ({ label, hint, colors }: Props) => (
  <FlexWidget
    style={{
      height: 'match_parent',
      width: 'match_parent',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.background,
      borderRadius: 24,
    }}
    clickAction="OPEN_APP"
  >
    <TextWidget
      text={label}
      style={{ fontSize: 20, fontWeight: 'bold', color: colors.foreground }}
    />
    <TextWidget text={hint} style={{ fontSize: 12, color: colors.muted }} />
  </FlexWidget>
);
