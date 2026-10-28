interface LockFormState {
  problem: string | null | undefined;
  secret: string;
  confirmation: string;
  changing: boolean;
  byFinger: boolean;
  current: string;
  share: number | null;
}

const provesCurrent = ({ changing, byFinger, current }: LockFormState) =>
  !changing || byFinger || current.length > 0;

export const lockFormReady = (state: LockFormState): boolean =>
  !state.problem &&
  state.secret === state.confirmation &&
  provesCurrent(state) &&
  state.share === null;

export const pinKeyboard = (kind: string) => ({
  keyboardType: kind === 'pin' ? ('number-pad' as const) : ('default' as const),
  maxLength: kind === 'pin' ? 12 : 64,
});

interface PasswordFormState {
  valid: boolean;
  kind: string;
  secret: string;
  changing: boolean;
  current: string;
  busy: boolean;
}

const digitsAllowed = (kind: string, secret: string) =>
  kind === 'password' || /^[0-9]*$/.test(secret);

export const passwordFormReady = (state: PasswordFormState): boolean =>
  state.valid &&
  digitsAllowed(state.kind, state.secret) &&
  (!state.changing || state.current.length > 0) &&
  !state.busy;

interface LockMode {
  changing: boolean;
  byFinger: boolean;
  currentKeyboard: 'number-pad' | 'default';
}

export const lockMode = (
  settings:
    | { hasSecret: boolean; biometricsEnabled: boolean; kind: string | null }
    | undefined,
): LockMode => {
  const changing = settings?.hasSecret ?? false;

  return {
    changing,
    byFinger: changing && (settings?.biometricsEnabled ?? false),
    currentKeyboard: settings?.kind === 'pin' ? 'number-pad' : 'default',
  };
};
