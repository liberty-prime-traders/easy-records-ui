import {TaxCategory} from '../../../platform-level/tax-type/tax-category.enum'
import {TaxRecoveryType} from '../../../platform-level/tax-type/tax-recovery-type.enum'

export interface AvailableTaxType {
  taxRecoveryType: TaxRecoveryType
  supportedTaxCategories: TaxCategory[]
}
