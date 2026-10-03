import { useRouter } from 'expo-router';

import { InstitutionList } from '@/features/banks/components/InstitutionList';

export const ConnectPanel = () => {
  const router = useRouter();

  return <InstitutionList onConnected={() => router.push('/banks')} />;
};
