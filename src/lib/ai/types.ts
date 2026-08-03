import { z } from 'zod';

export const aiScopeSchema = z.object({
  visibleAccountIds: z.array(z.string()).nullable(),
  readTransactions: z.boolean(),
  createTransactions: z.boolean(),
  modifyTransactions: z.boolean(),
  modifyCategoriesAndBudgets: z.boolean(),
});

export type AiScopes = z.infer<typeof aiScopeSchema>;

export const defaultAiScopes: AiScopes = {
  visibleAccountIds: null,
  readTransactions: true,
  createTransactions: true,
  modifyTransactions: false,
  modifyCategoriesAndBudgets: false,
};

export const createTransactionInput = z.object({
  type: z.enum(['expense', 'income', 'transfer']),
  amount: z.number().finite(),
  currency: z.string().length(3),
  accountId: z.string(),
  counterAccountId: z.string().optional(),
  categoryId: z.string().optional(),
  payeeName: z.string().optional(),
  occurredAt: z.iso.datetime(),
  note: z.string().optional(),
});

export const categorizeTransactionInput = z.object({
  transactionId: z.string(),
  categoryId: z.string(),
});

export const queryTransactionsInput = z.object({
  from: z.iso.datetime(),
  to: z.iso.datetime(),
  accountIds: z.array(z.string()).optional(),
  categoryIds: z.array(z.string()).optional(),
});

export type CreateTransactionInput = z.infer<typeof createTransactionInput>;
export type CategorizeTransactionInput = z.infer<
  typeof categorizeTransactionInput
>;
export type QueryTransactionsInput = z.infer<typeof queryTransactionsInput>;

export const aiToolNames = [
  'createTransaction',
  'categorizeTransaction',
  'queryTransactions',
] as const;

export type AiToolName = (typeof aiToolNames)[number];

export interface AiProposal<TName extends AiToolName = AiToolName> {
  tool: TName;
  input: unknown;
  summary: string;
  requiresConfirmation: boolean;
}
