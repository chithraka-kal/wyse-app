export type Tier = 'big' | 'medium' | 'small';

export function tierFromPrice(price: number): Tier {
  if (price >= 200) return 'big';
  if (price >= 50) return 'medium';
  return 'small';
}
