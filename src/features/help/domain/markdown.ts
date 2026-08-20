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

export interface Span {
  text: string;
  strong: boolean;
}

const STRONG = /\*\*(.+?)\*\*/g;

export const spansIn = (text: string): Span[] => {
  const spans: Span[] = [];
  let at = 0;

  for (const found of text.matchAll(STRONG)) {
    const start = found.index;
    if (start > at) spans.push({ text: text.slice(at, start), strong: false });

    spans.push({ text: found[1] ?? '', strong: true });
    at = start + found[0].length;
  }

  if (at < text.length) spans.push({ text: text.slice(at), strong: false });

  return spans.length > 0 ? spans : [{ text, strong: false }];
};
