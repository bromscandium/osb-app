export interface MccBand {
  from: number;
  to: number;
  name: string;
}

export const MCC_BANDS: readonly MccBand[] = [
  { from: 5411, to: 5411, name: 'Groceries' },
  { from: 5412, to: 5422, name: 'Groceries' },
  { from: 5441, to: 5499, name: 'Groceries' },
  { from: 5811, to: 5814, name: 'Restaurants' },
  { from: 5912, to: 5912, name: 'Health' },
  { from: 8011, to: 8099, name: 'Health' },
  { from: 4121, to: 4121, name: 'Taxi' },
  { from: 4111, to: 4131, name: 'Transport' },
  { from: 5541, to: 5542, name: 'Fuel' },
  { from: 7523, to: 7523, name: 'Transport' },
  { from: 3000, to: 3350, name: 'Travel' },
  { from: 4511, to: 4582, name: 'Travel' },
  { from: 3501, to: 3999, name: 'Travel' },
  { from: 7011, to: 7011, name: 'Travel' },
  { from: 5611, to: 5699, name: 'Clothing' },
  { from: 5945, to: 5949, name: 'Clothing' },
  { from: 5732, to: 5734, name: 'Electronics' },
  { from: 5943, to: 5943, name: 'Electronics' },
  { from: 4812, to: 4816, name: 'Communication' },
  { from: 4899, to: 4899, name: 'Communication' },
  { from: 4900, to: 4900, name: 'Utilities' },
  { from: 7832, to: 7841, name: 'Entertainment' },
  { from: 7911, to: 7999, name: 'Entertainment' },
  { from: 5815, to: 5818, name: 'Entertainment' },
  { from: 7997, to: 7997, name: 'Sport' },
  { from: 5940, to: 5941, name: 'Sport' },
  { from: 8211, to: 8299, name: 'Education' },
  { from: 5942, to: 5942, name: 'Education' },
  { from: 7230, to: 7298, name: 'Beauty' },
  { from: 5977, to: 5977, name: 'Beauty' },
  { from: 5995, to: 5995, name: 'Pets' },
  { from: 742, to: 742, name: 'Pets' },
  { from: 5992, to: 5992, name: 'Gifts' },
  { from: 8398, to: 8398, name: 'Charity' },
  { from: 6010, to: 6012, name: 'Cash' },
  { from: 6051, to: 6051, name: 'Cash' },
  { from: 5200, to: 5271, name: 'Home' },
  { from: 5712, to: 5722, name: 'Home' },
  { from: 1711, to: 1799, name: 'Home' },
  { from: 6300, to: 6399, name: 'Insurance' },
];

export const mccName = (code: number | null): string | null => {
  if (code === null || !Number.isInteger(code)) return null;

  const band = MCC_BANDS.find((one) => code >= one.from && code <= one.to);

  return band ? band.name : null;
};

const BAND_ALIASES: Record<string, readonly string[]> = {
  Groceries: ['grocery', 'supermarket', 'food'],
  Restaurants: ['restaurant', 'cafe', 'coffee', 'eating out'],
  Health: ['healthcare', 'medicine', 'pharmacy', 'doctor'],
  Taxi: ['cab', 'ride'],
  Transport: ['transportation', 'travel card', 'commute'],
  Fuel: ['petrol', 'gas', 'gasoline'],
  Travel: ['trips', 'trip', 'holiday', 'vacation'],
  Clothing: ['clothes', 'apparel', 'shoes'],
  Electronics: ['electronic', 'gadgets', 'tech'],
  Communication: ['phone', 'mobile', 'internet'],
  Utilities: ['utility', 'bills'],
  Entertainment: ['fun', 'leisure', 'cinema'],
  Sport: ['sports', 'gym', 'fitness'],
  Education: ['school', 'courses', 'books'],
  Beauty: ['salon', 'haircut', 'cosmetics'],
  Pets: ['pet', 'animals'],
  Gifts: ['gift', 'presents'],
  Charity: ['donation', 'donations'],
  Cash: ['withdrawal', 'atm'],
  Home: ['house', 'household', 'furniture', 'repairs'],
  Insurance: ['insurances'],
};

export const mccNames = (code: number | null): readonly string[] => {
  const name = mccName(code);
  if (!name) return [];

  return [name, ...(BAND_ALIASES[name] ?? [])].map((one) => one.toLowerCase());
};
