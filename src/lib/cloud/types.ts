import type {
  CredentialField,
  Credentials,
  ProviderResult,
} from '@/lib/providers/types';

export interface CloudFile {
  name: string;
  path: string;
  size: number | null;
  changedAt: string | null;
}

export interface CloudProvider {
  readonly id: string;
  readonly displayName: string;
  readonly fields: readonly CredentialField[];
  upload(
    credentials: Credentials,
    name: string,
    fileUri: string,
  ): Promise<ProviderResult<CloudFile>>;
  list(credentials: Credentials): Promise<ProviderResult<CloudFile[]>>;
  download(
    credentials: Credentials,
    path: string,
    intoUri: string,
  ): Promise<ProviderResult<string>>;
  remove(
    credentials: Credentials,
    path: string,
  ): Promise<ProviderResult<undefined>>;
}
