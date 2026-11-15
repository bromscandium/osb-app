import i18next from 'i18next';

import { logger } from '.';
import { labelIndex, routeOf, safeLabel, type LabelIndex } from './activity';

const ui = logger('ui');

let route = '/';
let indexed: { language: string | undefined; index: LabelIndex } | null = null;

const currentIndex = (): LabelIndex => {
  const language: string | undefined = i18next.language;

  if (indexed !== null && indexed.language === language) return indexed.index;

  const index = labelIndex(
    i18next.isInitialized
      ? i18next.getResourceBundle(language, 'translation')
      : undefined,
  );
  indexed = { language, index };

  return index;
};

export const logScreen = (segments: readonly string[]): void => {
  route = routeOf(segments);
  ui.info('ui.screen', { screen: route });
};

export interface TapLog {
  kind: string;
  label?: string | null;
  icon?: string | null;
}

export const logTap = ({ kind, label, icon }: TapLog): void => {
  ui.debug('ui.tap', {
    kind,
    screen: route,
    label: safeLabel(currentIndex(), label, icon),
  });
};

export const logRow = (list: string, index: number): void => {
  ui.debug('ui.row', { list, screen: route, row: index + 1 });
};

export const logSheet = (state: 'open' | 'close'): void => {
  ui.debug(`ui.sheet.${state}`, { screen: route });
};
