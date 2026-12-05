export function toMinorUnits(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

export function fromMinorUnits(minor: number): number {
  return minor / 100;
}

export function formatLkr(minor: number): string {
  return `LKR ${(minor / 100).toFixed(2)}`;
}
