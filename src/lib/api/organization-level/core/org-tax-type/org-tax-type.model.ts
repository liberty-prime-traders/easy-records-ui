import {TaxRecoveryType} from '../../../platform-level/tax-type/tax-recovery-type.enum'
import {BaseModel} from '../../../util/base-api/base.model'
import {TaxApplicationLevel} from '../../../platform-level/tax-type/tax-application-level.enum'
import {TaxCategory} from '../../../platform-level/tax-type/tax-category.enum'
import {OrgTaxTypeStatus} from './org-tax-type-status.enum'

export interface OrgTaxType extends BaseModel {
  createdOn?: string
  jurisdictionTaxTypeId?: string
  platformTaxId?: string
  taxLabel?: string
  taxRecoveryType: TaxRecoveryType
  status?: OrgTaxTypeStatus
  payableAccountCode?: string
  recoverableAccountCode?: string
  payableAccount?: string
  recoverableAccount?: string
  taxApplicationLevel?: TaxApplicationLevel
  supportedTaxCategories?: TaxCategory[]
}
