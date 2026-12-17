import {BaseModel} from '../../util/base-api/base.model'
import {CalculationMethod} from './calculation-method.enum'
import {TaxApplicationLevel} from './tax-application-level.enum'
import {TaxCategory} from './tax-category.enum'
import {TaxRecoveryType} from './tax-recovery-type.enum'


export interface TaxType extends BaseModel {
  name?: string
  description?: string
  calculationMethod: CalculationMethod
  taxRecoveryType: TaxRecoveryType
  taxApplicationLevel: TaxApplicationLevel
  supportedTaxCategories: TaxCategory[]
  code?: string
  createdOn?: string
}
