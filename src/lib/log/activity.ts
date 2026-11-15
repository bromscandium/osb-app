const GROUP = /^\(.*\)$/;

export const routeOf = (segments: readonly string[]): string =>
  `/${segments.filter((segment) => !GROUP.test(segment)).join('/')}`;

export type LabelIndex = ReadonlyMap<string, string>;

const collect = (
  tree: unknown,
  prefix: string,
  into: Map<string, string>,
): void => {
  if (typeof tree === 'string') {
    if (tree && !into.has(tree)) into.set(tree, prefix);
    return;
  }

  if (!tree || typeof tree !== 'object') return;

  for (const [key, value] of Object.entries(tree)) {
    collect(value, prefix ? `${prefix}.${key}` : key, into);
  }
};

export const labelIndex = (bundle: unknown): LabelIndex => {
  const into = new Map<string, string>();
  collect(bundle, '', into);

  return into;
};

export const safeLabel = (
  index: LabelIndex,
  label?: string | null,
  icon?: string | null,
): string => (label ? index.get(label) : undefined) ?? icon ?? 'custom';
