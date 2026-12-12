import {BaseModel} from '../../../util/base-api/base.model'

export type PriceBasis = 'INCLUDES_TAX' | 'EXCLUDES_TAX'
export type OrgDefaultPriceBasisStatus = 'UPCOMING' | 'ACTIVE' | 'ENDED'

export interface OrgDefaultPriceBasisRow {
  id: string
  priceBasis: PriceBasis
  startDate: string
  endDate: string | null
  status: OrgDefaultPriceBasisStatus
}

export interface OrgPricingCard extends BaseModel {
  module: string
  direction: 'OUTPUT' | 'INPUT'
  heading: string
  currentPriceBasis: PriceBasis | null
  currentSince: string | null
  rows: OrgDefaultPriceBasisRow[]
}

export interface OrgDefaultPriceBasisChange {
  module: string
  direction: string
  priceBasis: PriceBasis
  startDate: string
}
