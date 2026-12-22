import {BaseModel} from '../../../util/base-api/base.model'
import {TaxCategory} from '../../../platform-level/tax-type/tax-category.enum'

export interface TaxCategoryUsage {
  noun: string
  count: number
}

export interface OrgTaxTypeCategory extends BaseModel {
  orgJurisdictionTaxTypeId: string
  taxCategory: TaxCategory
  startDate: string
  endDate?: string | null
  offered: boolean
  currentRatePercentage?: number | null
  currentRateFlatAmount?: number | null
  currentDefault: boolean
  usedBy: TaxCategoryUsage[]
}
