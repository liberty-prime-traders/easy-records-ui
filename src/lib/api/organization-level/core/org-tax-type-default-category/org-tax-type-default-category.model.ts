import {BaseModel} from '../../../util/base-api/base.model'
import {TaxCategory} from '../../../platform-level/tax-type/tax-category.enum'
import {DefaultCategoryStatus} from './default-category-status.enum'

export interface OrgTaxTypeDefaultCategory extends BaseModel {
  orgJurisdictionTaxTypeId: string
  taxCategory: TaxCategory
  taxCategoryLabel: string
  status: DefaultCategoryStatus
  startDate: string
  endDate?: string | null
  rateIsMissing: boolean
}
