export function computeRangePosition(current: number, low: number, high: number): number {
  if (high === low) return 50
  return Math.max(0, Math.min(100, ((current - low) / (high - low)) * 100))
}

export function computePctFromLow(current: number, low: number): string {
  return (((current - low) / low) * 100).toFixed(1)
}

export function computePctFromHigh(current: number, high: number): string {
  return (((high - current) / high) * 100).toFixed(1)
}
