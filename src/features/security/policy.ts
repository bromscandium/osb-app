export const secretKinds = ['pin', 'password'] as const;
export type SecretKind = (typeof secretKinds)[number];

export const MIN_PIN_LENGTH = 4;
export const MIN_PASSWORD_LENGTH = 6;

export type SecretProblem = 'tooShort' | 'notNumeric';

export const minimumLength = (kind: SecretKind): number =>
  kind === 'pin' ? MIN_PIN_LENGTH : MIN_PASSWORD_LENGTH;

export const validateSecret = (
  kind: SecretKind,
  secret: string,
): SecretProblem | null => {
  if (secret.length < minimumLength(kind)) return 'tooShort';
  if (kind === 'pin' && !/^[0-9]+$/.test(secret)) return 'notNumeric';
  return null;
};
