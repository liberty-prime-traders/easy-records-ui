import {TaxCategory} from '../../../platform-level/tax-type/tax-category.enum'
import {BaseModel} from '../../../util/base-api/base.model'

export interface TaxRate extends BaseModel {
  orgJurisdictionTaxTypeId?: string
  taxLabel?: string
  taxCategory?: TaxCategory | null
  name?: string
  ratePercentage?: number
  rateFlatAmount?: number
  startDate?: string
  endDate?: string
  parentIsActive?: boolean
}
