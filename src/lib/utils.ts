// lib/utils.ts
import type { FinnhubQuote } from '@/types/stock'

/**
 * Format a metric value for display. Returns '—' for null, undefined, or non-finite values.
 * Never shows $0.00 or NaN for missing financial data.
 */
export function formatMetric(
  value: number | null | undefined,
  format: 'currency' | 'percent' | 'number' = 'number'
): string {
  if (value === null || value === undefined || !isFinite(value)) return '—'
  if (format === 'currency') return `$${value.toFixed(2)}`
  if (format === 'percent') return `${value.toFixed(2)}%`
  return value.toLocaleString()
}

/**
 * Detect market-closed state. Finnhub returns zeros (not errors) when market is closed.
 * Returns true if quote is null, price is 0, or timestamp is stale (>9 hours old).
 */
export function isMarketClosed(quote: FinnhubQuote | null): boolean {
  if (!quote) return true
  if (quote.c === 0) return true
  // If timestamp is more than 9 hours old — conservative, handles pre-market and weekends
  const nineHoursAgo = Date.now() / 1000 - 9 * 60 * 60
  return quote.t < nineHoursAgo
}
