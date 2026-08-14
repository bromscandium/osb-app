import type { ProviderResult } from '@/lib/providers/types';

export interface AiRequest {
  system: string;
  user: string;
  maxTokens: number;
}

export interface AiVendor {
  readonly id: string;
  readonly displayName: string;
  readonly keySlot: string;
  readonly models: readonly string[];
  ask(
    key: string,
    model: string,
    request: AiRequest,
  ): Promise<ProviderResult<string>>;
}
