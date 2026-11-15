export interface AccountSideSource {
  accountId: string | null;
  accountName: string | null;
  accountIcon?: string | null;
  accountColor?: string | null;
}

export const accountSide = (source: AccountSideSource, everyAccount: string) =>
  source.accountId
    ? {
        name: source.accountName ?? everyAccount,
        icon: source.accountIcon ?? null,
        color: source.accountColor ?? null,
      }
    : { name: everyAccount, icon: 'Wallet', color: null };
