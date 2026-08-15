import type { ProviderResult } from '@/lib/providers/types';

export interface AiTool {
  name: string;
  purpose: string;
}

export interface AiRequest {
  system: string;
  user: string;
  maxTokens: number;
  tools?: readonly AiTool[];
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
