'use no memo';

import { FlexWidget, SvgWidget } from 'react-native-android-widget';
import type { ColorProp } from 'react-native-android-widget';

interface Props {
  accent: ColorProp;
  onAccent: ColorProp;
  uri: string;
}

const CORNER = 28;
const MARK = 28;

const plus = (colour: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 4v16M4 12h16" stroke="${colour}" stroke-width="3" stroke-linecap="round"/></svg>`;

export const QuickAddWidget = ({ accent, onAccent, uri }: Props) => (
  <FlexWidget
    style={{
      height: 'match_parent',
      width: 'match_parent',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: accent,
      borderRadius: CORNER,
    }}
    clickAction="OPEN_URI"
    clickActionData={{ uri }}
  >
    <SvgWidget
      svg={plus(String(onAccent))}
      style={{ height: MARK, width: MARK }}
    />
  </FlexWidget>
);
