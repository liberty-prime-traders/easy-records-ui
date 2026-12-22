import {required, schema} from '@angular/forms/signals'
import {AvailableTaxType} from '../../../../../api/organization-level/core/available-tax-types/available-tax-type.model'
import {OrgTaxType} from '../../../../../api/organization-level/core/org-tax-type/org-tax-type.model'
import {TaxCategory} from '../../../../../api/platform-level/tax-type/tax-category.enum'
import {TaxRecoveryType} from '../../../../../api/platform-level/tax-type/tax-recovery-type.enum'

export namespace OrgTaxTypeAddFormDefinition {

  export interface FormModel {
    jurisdictionTaxTypeId: string
    taxRecoveryType: TaxRecoveryType | ''
    supportedTaxCategories: TaxCategory[]
    defaultTaxCategory: TaxCategory | ''
    payableAccountCode: string
    recoverableAccountCode: string
  }

  export const fieldMap = new Map<keyof FormModel, string>([
    ['jurisdictionTaxTypeId', 'Tax Type'],
    ['defaultTaxCategory', 'Default Tax Category'],
    ['payableAccountCode', 'Payable Account'],
    ['recoverableAccountCode', 'Recoverable Account']
  ])

  export const defaultFormModel = (): FormModel => ({
    jurisdictionTaxTypeId: '',
    taxRecoveryType: '',
    supportedTaxCategories: [],
    defaultTaxCategory: TaxCategory.STANDARD,
    payableAccountCode: '',
    recoverableAccountCode: ''
  })

  export const initialTaxCategory = (supportedTaxCategories: TaxCategory[]): TaxCategory | '' => {
    if (supportedTaxCategories.includes(TaxCategory.STANDARD)) return TaxCategory.STANDARD
    return supportedTaxCategories.length === 1 ? supportedTaxCategories[0] : ''
  }

  export const needsTaxCategoryChoice = (supportedTaxCategories: TaxCategory[]): boolean => supportedTaxCategories.length > 1

  export const applyAvailableTaxType = (formModel: FormModel, availableTaxType?: AvailableTaxType): FormModel => ({
    ...formModel,
    taxRecoveryType: availableTaxType?.taxRecoveryType ?? '',
    supportedTaxCategories: availableTaxType?.supportedTaxCategories ?? [],
    defaultTaxCategory: availableTaxType ? initialTaxCategory(availableTaxType.supportedTaxCategories) : TaxCategory.STANDARD
  })

  export const formSchema = schema<FormModel>((path) => {
    required(path.jurisdictionTaxTypeId)
    required(path.defaultTaxCategory, {
      when: ({valueOf}) => valueOf(path.supportedTaxCategories).length > 0
    })
    required(path.payableAccountCode)
    required(path.recoverableAccountCode, {
      when: ({valueOf}) => valueOf(path.taxRecoveryType) === TaxRecoveryType.RECOVERABLE
    })
  })

  export const convertToBackendModel = (formValue: FormModel): Partial<OrgTaxType> & {defaultTaxCategory?: TaxCategory} => ({
    jurisdictionTaxTypeId: formValue.jurisdictionTaxTypeId,
    payableAccountCode: formValue.payableAccountCode,
    recoverableAccountCode: formValue.recoverableAccountCode || undefined,
    defaultTaxCategory: formValue.supportedTaxCategories.length > 0 ? formValue.defaultTaxCategory as TaxCategory : undefined
  })
}
