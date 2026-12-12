import type { Quote, VehicleClass } from './types'

/**
 * Sample tariff. In Finland taxi prices are set freely by operators, but the
 * fare (or its basis) must be given before the journey and may not change
 * during it (Act on Transport Services). We therefore always quote a fixed total.
 */
export const TARIFF = {
  startFee: 6.9,
  perKm: 1.6,
  perMin: 0.8,
  minimum: 9.9,
}

/** Reduced VAT rate for passenger transport in Finland since 1 Jan 2026. */
export const VAT_RATE = 0.135

export const CLASS_MULTIPLIER: Record<VehicleClass, number> = {
  standard: 1,
  estate: 1.15,
  van: 1.45,
  electric: 1,
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function quoteFare(distanceKm: number, durationMin: number, cls: VehicleClass): Quote {
  const m = CLASS_MULTIPLIER[cls]
  const startFee = TARIFF.startFee * m
  const distanceFee = distanceKm * TARIFF.perKm * m
  const timeFee = durationMin * TARIFF.perMin * m
  // Round the total to 10 cents so the rider sees a clean fixed price.
  const total = Math.max(TARIFF.minimum, Math.round((startFee + distanceFee + timeFee) * 10) / 10)
  const vat = round2(total - total / (1 + VAT_RATE))
  return {
    distanceKm: round2(distanceKm),
    durationMin: Math.round(durationMin),
    startFee: round2(startFee),
    distanceFee: round2(distanceFee),
    timeFee: round2(timeFee),
    total,
    vat,
    vatRate: VAT_RATE,
  }
}

/** Driver payout: fare excluding VAT minus the platform commission. */
export const COMMISSION = 0.15
export const payout = (grossInclVat: number) => round2((grossInclVat / (1 + VAT_RATE)) * (1 - COMMISSION))
