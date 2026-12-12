import { describe, expect, it } from 'vitest'
import { CLASS_MULTIPLIER, COMMISSION, payout, quoteFare, TARIFF, VAT_RATE } from './pricing'

describe('quoteFare', () => {
  it('adds start, distance and time fees into a fixed total', () => {
    const q = quoteFare(10, 20, 'standard')
    expect(q.startFee).toBe(6.9)
    expect(q.distanceFee).toBe(16)
    expect(q.timeFee).toBe(16)
    expect(q.total).toBe(38.9)
  })

  it('rounds the total to 10 cents', () => {
    const q = quoteFare(3.33, 7, 'standard')
    expect(Math.round(q.total * 10)).toBeCloseTo(q.total * 10, 6)
  })

  it('applies the minimum fare to very short rides', () => {
    expect(quoteFare(0.2, 1, 'standard').total).toBe(TARIFF.minimum)
  })

  it.each(Object.entries(CLASS_MULTIPLIER))('scales %s by its multiplier', (cls, m) => {
    const base = quoteFare(20, 30, 'standard')
    const q = quoteFare(20, 30, cls as keyof typeof CLASS_MULTIPLIER)
    expect(q.startFee).toBeCloseTo(base.startFee * m, 1)
    expect(q.total).toBeGreaterThanOrEqual(base.total * m - 0.1)
  })

  it('never lets a longer ride cost less', () => {
    let last = 0
    for (let km = 1; km <= 60; km += 3) {
      const total = quoteFare(km, km * 2, 'standard').total
      expect(total).toBeGreaterThanOrEqual(last)
      last = total
    }
  })
})

describe('VAT (Finland, reduced rate for passenger transport)', () => {
  it('uses 13.5%', () => {
    expect(VAT_RATE).toBe(0.135)
  })

  it('includes VAT in the total, not on top of it', () => {
    const q = quoteFare(10, 20, 'standard')
    expect(q.vat).toBeCloseTo(q.total - q.total / 1.135, 2)
    expect(q.total - q.vat).toBeCloseTo(q.total / 1.135, 2)
  })

  it('matches a hand-worked example: 113.50 € includes 13.50 € VAT', () => {
    expect(quoteFare(60.25, 0, 'standard').total).toBe(103.3) // sanity: tariff applies
    const total = 113.5
    expect(Math.round((total - total / (1 + VAT_RATE)) * 100) / 100).toBe(13.5)
  })
})

describe('payout', () => {
  it('removes VAT, then the platform commission', () => {
    expect(COMMISSION).toBe(0.15)
    expect(payout(113.5)).toBe(85)
    expect(payout(0)).toBe(0)
  })
})
