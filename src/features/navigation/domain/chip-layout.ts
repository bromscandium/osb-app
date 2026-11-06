export interface ChipLayout {
  fits: boolean;
  widths: number[];
  offsets: number[];
  total: number;
}

export const chipLayout = (
  natural: readonly number[],
  span: number,
): ChipLayout => {
  const count = Math.max(1, natural.length);
  const wanted = natural.reduce((sum, width) => sum + width, 0);
  const fits = wanted <= span;
  const widths = fits ? natural.map(() => span / count) : [...natural];

  const offsets = widths.map((_width, at) =>
    widths.slice(0, at).reduce((sum, width) => sum + width, 0),
  );

  return { fits, widths, offsets, total: fits ? span : wanted };
};

export const centredScroll = (
  layout: ChipLayout,
  at: number,
  span: number,
): number => {
  const middle = (layout.offsets[at] ?? 0) + (layout.widths[at] ?? 0) / 2;
  const furthest = Math.max(0, layout.total - span);

  return Math.min(furthest, Math.max(0, middle - span / 2));
};

export const EDGE_SLACK = 2;

export const hiddenEdges = (
  scrolled: number,
  total: number,
  span: number,
): { start: boolean; end: boolean } => ({
  start: scrolled > EDGE_SLACK,
  end: scrolled + span < total - EDGE_SLACK,
});
