import {PriceBasis} from '../api/organization-level/core/org-pricing/org-pricing.model'

export const EXAMPLE_TAX_RATE_PERCENT = 16
export const EXAMPLE_PRICE = 1160

export interface PricingExample {
  tax: number
  total: number
}

// A price read as including tax holds the tax inside it; read as excluding tax, the tax is added on top.
export const pricingExample = (priceBasis: PriceBasis, price = EXAMPLE_PRICE): PricingExample => {
  const rate = EXAMPLE_TAX_RATE_PERCENT
  if (priceBasis === 'INCLUDES_TAX') {
    return {tax: round(price * rate / (100 + rate)), total: price}
  }
  const tax = round(price * rate / 100)
  return {tax, total: round(price + tax)}
}

const round = (value: number): number => Math.round(value * 100) / 100
