import { anthropic } from './anthropic';
import { gemini } from './gemini';
import { openai } from './openai';
import { openrouter } from './openrouter';
import type { AiVendor } from './types';

export const aiVendors: readonly AiVendor[] = [
  gemini,
  openai,
  anthropic,
  openrouter,
];

export const vendorById = (id: string | null): AiVendor | null =>
  aiVendors.find((vendor) => vendor.id === id) ?? null;
