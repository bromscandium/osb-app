import type { ProviderResult } from '@/lib/providers/types';

export interface ToolParameters {
  type: 'object';
  properties: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  required?: readonly string[];
}

export interface AiTool {
  name: string;
  purpose: string;
  parameters: ToolParameters;
}

export interface AiPicture {
  base64: string;
  mime: string;
}

export interface AiRequest {
  system: string;
  user: string;
  maxTokens: number;
  tools?: readonly AiTool[];
  picture?: AiPicture;
}

export interface AiSound {
  base64: string;
  mime: string;
}

export interface AiVendor {
  readonly id: string;
  readonly displayName: string;
  readonly keySlot: string;
  readonly models: readonly string[];
  readonly fallback?: string;
  ask(
    key: string,
    model: string,
    request: AiRequest,
  ): Promise<ProviderResult<string>>;
  readonly converse?: (
    key: string,
    model: string,
    request: AiTurnsRequest,
  ) => Promise<ProviderResult<AiStep>>;
  hear?(
    key: string,
    model: string,
    sound: AiSound,
  ): Promise<ProviderResult<string>>;
}

export interface AiCall {
  id: string | null;
  name: string;
  args: Readonly<Record<string, unknown>>;
}

export interface AiToolResult {
  call: AiCall;
  text: string;
}

export type AiTurn =
  | { role: 'user'; text: string }
  | { role: 'model'; raw: unknown }
  | { role: 'tools'; results: readonly AiToolResult[] };

export type AiStep =
  | { kind: 'text'; text: string }
  | { kind: 'calls'; calls: readonly AiCall[]; raw: unknown };

export interface AiTurnsRequest {
  system: string;
  turns: readonly AiTurn[];
  maxTokens: number;
  tools: readonly AiTool[];
}
