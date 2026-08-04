import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/screen';
import { DrawerButton } from '@/components/navigation/DrawerButton';

type Props = Omit<React.ComponentProps<typeof Screen>, 'leading'> & {
  title: string;
};

/**
 * A screen reachable from the drawer. It is the same header as everywhere else
 * with the menu button already in place, so no screen has to remember to add
 * one — a page without it is a page the user cannot navigate away from.
 */
export const DrawerScreen = ({ title, ...props }: Props) => {
  const { t } = useTranslation();

  return (
    <Screen
      leading={<DrawerButton label={t('common.menu')} />}
      title={title}
      {...props}
    />
  );
};
