export type BlockKind = 'heading' | 'bullet' | 'paragraph';

export interface Block {
  kind: BlockKind;
  text: string;
}

export const blocksIn = (source: string): Block[] =>
  source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      if (line.startsWith('## ')) {
        return { kind: 'heading' as const, text: line.slice(3).trim() };
      }

      if (line.startsWith('- ')) {
        return { kind: 'bullet' as const, text: line.slice(2).trim() };
      }

      return { kind: 'paragraph' as const, text: line };
    });
