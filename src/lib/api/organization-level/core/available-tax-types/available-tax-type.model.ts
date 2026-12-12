import {TaxCategory} from '../../../platform-level/tax-type/tax-category.enum'
import {TaxApplicationLevel} from '../../../platform-level/tax-type/tax-application-level.enum'
import {TaxRecoveryType} from '../../../platform-level/tax-type/tax-recovery-type.enum'

export interface AvailableTaxType {
  taxRecoveryType: TaxRecoveryType
  taxApplicationLevel: TaxApplicationLevel
  supportedTaxCategories: TaxCategory[]
}
