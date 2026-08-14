import { dropSecret, putSecret, readSecret } from '@/lib/secrets/store';

const KEY = 'backup.password';

export const heldPassword = (): Promise<string | null> => readSecret(KEY);

export const holdPassword = (password: string): Promise<void> =>
  putSecret(KEY, password);

export const forgetPassword = (): Promise<void> => dropSecret(KEY);
