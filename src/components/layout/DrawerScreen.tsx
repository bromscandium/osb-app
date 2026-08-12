import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { DrawerButton } from '@/components/navigation/DrawerButton';

type Props = Omit<React.ComponentProps<typeof Screen>, 'leading'> & {
  title: string;
};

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
