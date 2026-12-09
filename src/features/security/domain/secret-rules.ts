import type { TranslationKey } from '@/lib/i18n/keys';

import type { SecretKind } from './policy';

export interface SecretRule {
  key: TranslationKey;
  met: boolean;
}

export const secretRules = (
  kind: SecretKind,
  minimum: number,
  secret: string,
): SecretRule[] => [
  kind === 'pin'
    ? { key: 'security.rules.digits', met: /^\d+$/.test(secret) }
    : { key: 'security.rules.anything', met: secret.length > 0 },
  { key: 'security.errors.tooShort', met: secret.length >= minimum },
];
