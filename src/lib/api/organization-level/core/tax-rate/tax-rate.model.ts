import {BaseModel} from '../../../util/base-api/base.model'
import {TaxCategory} from '../../../platform-level/tax-type/tax-category.enum'

export interface TaxRate extends BaseModel {
  orgJurisdictionTaxTypeId?: string
  taxCategory?: TaxCategory | null
  taxLabel?: string
  name?: string
  ratePercentage?: number
  rateFlatAmount?: number
  taxIsBilledToCustomerSeparately?: boolean
  taxIsIncludedInTaxableAmount?: boolean
  startDate?: string
  endDate?: string
  parentIsActive?: boolean
}
