import { useCallback, useEffect, useState } from 'react';
import type { PhoneApp } from '@modules/osb-notices';

import { scanPhoneIcons, storedPhoneIcons } from '@/lib/phone-icons';

export const usePhoneApps = (active: boolean) => {
  const [list, setList] = useState<readonly PhoneApp[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!active) return;

    void storedPhoneIcons().then(setList);
  }, [active]);

  const rescan = useCallback(() => {
    setBusy(true);
    void scanPhoneIcons(true)
      .then(setList)
      .finally(() => setBusy(false));
  }, []);

  return { list, busy, rescan };
};
