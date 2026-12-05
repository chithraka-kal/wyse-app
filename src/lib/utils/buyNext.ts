export type BuyItem = {
  id: number;
  priority: number;
  priceMinor: number;
  addedAt: string;
  status: string;
  zone: string;
};

// Lower score = buy sooner (urgent = 1). Older items get a bonus; pricier items are pushed back.
export function scoreSavingItem(item: BuyItem, now = new Date()): number {
  const ageInDays = (now.getTime() - new Date(item.addedAt).getTime()) / 86_400_000;
  return item.priority * 1000 - Math.floor(ageInDays / 7) * 100 + item.priceMinor / 100 / 10;
}

export function getBuyNextItem<T extends BuyItem>(items: T[]): T | null {
  const active = items.filter((i) => i.status === 'active' && i.zone === 'saving');
  if (active.length === 0) return null;
  return [...active].sort((a, b) => scoreSavingItem(a) - scoreSavingItem(b))[0];
}
