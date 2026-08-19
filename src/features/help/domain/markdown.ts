export type BlockKind =
  | 'heading'
  | 'subheading'
  | 'bullet'
  | 'numbered'
  | 'quote'
  | 'divider'
  | 'paragraph';

export interface Block {
  kind: BlockKind;
  text: string;
  marker?: string;
}

const NUMBERED = /^(\d+)\.\s+(.*)$/;

const blockFor = (line: string): Block => {
  if (line === '---') return { kind: 'divider', text: '' };

  if (line.startsWith('### ')) {
    return { kind: 'subheading', text: line.slice(4).trim() };
  }

  if (line.startsWith('## ')) {
    return { kind: 'heading', text: line.slice(3).trim() };
  }

  if (line.startsWith('> ')) {
    return { kind: 'quote', text: line.slice(2).trim() };
  }

  if (line.startsWith('- ')) {
    return { kind: 'bullet', text: line.slice(2).trim() };
  }

  const numbered = NUMBERED.exec(line);

  if (numbered) {
    return {
      kind: 'numbered',
      text: (numbered[2] ?? '').trim(),
      marker: numbered[1],
    };
  }

  return { kind: 'paragraph', text: line };
};

export const blocksIn = (source: string): Block[] =>
  source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map(blockFor);
