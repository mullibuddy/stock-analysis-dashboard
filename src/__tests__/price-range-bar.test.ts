import { describe, it, expect } from 'vitest'
import { computeRangePosition, computePctFromLow, computePctFromHigh } from '@/components/dashboard/PriceChart'

describe('computeRangePosition', () => {
  it('returns midpoint for price at center of range', () => {
    expect(computeRangePosition(150, 100, 200)).toBe(50)
  })

  it('returns 0 at 52W low', () => {
    expect(computeRangePosition(100, 100, 200)).toBe(0)
  })

  it('returns 100 at 52W high', () => {
    expect(computeRangePosition(200, 100, 200)).toBe(100)
  })

  it('clamps above 100 when price exceeds 52W high', () => {
    expect(computeRangePosition(250, 100, 200)).toBe(100)
  })

  it('clamps below 0 when price is under 52W low', () => {
    expect(computeRangePosition(50, 100, 200)).toBe(0)
  })

  it('returns 50 when high === low (zero-division guard)', () => {
    expect(computeRangePosition(150, 150, 150)).toBe(50)
  })
})

describe('computePctFromLow', () => {
  it('returns "50.0" for price 50% above low', () => {
    expect(computePctFromLow(150, 100)).toBe('50.0')
  })
})

describe('computePctFromHigh', () => {
  it('returns "25.0" for price 25% below high', () => {
    expect(computePctFromHigh(150, 200)).toBe('25.0')
  })
})
