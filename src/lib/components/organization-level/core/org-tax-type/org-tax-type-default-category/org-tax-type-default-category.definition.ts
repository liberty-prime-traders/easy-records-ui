import {required, schema} from '@angular/forms/signals'
import {TaxCategory} from '../../../../../api/platform-level/tax-type/tax-category.enum'
import {OrgTaxTypeDefaultCategoryChangePayload} from '../../../../../api/organization-level/core/org-tax-type-default-category/org-tax-type-default-category.service'

export namespace OrgTaxTypeDefaultCategoryDefinition {

  export interface FormModel {
    orgJurisdictionTaxTypeId: string
    taxCategory: TaxCategory | ''
    startDate: Date | null
  }

  export const fieldMap = new Map<keyof FormModel, string>([
    ['taxCategory', 'Tax Category'],
    ['startDate', 'Starts on']
  ])

  export const tomorrow = (): Date => {
    const date = new Date()
    date.setDate(date.getDate() + 1)
    return date
  }

  export const defaultFormModel = (orgJurisdictionTaxTypeId: string): FormModel => ({
    orgJurisdictionTaxTypeId,
    taxCategory: '',
    startDate: tomorrow()
  })

  export const formSchema = schema<FormModel>((path) => {
    required(path.taxCategory)
    required(path.startDate)
  })

  export const toIsoLocalDate = (date: Date): string => {
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${date.getFullYear()}-${month}-${day}`
  }

  export const convertToBackendModel = (formValue: FormModel): OrgTaxTypeDefaultCategoryChangePayload => ({
    orgJurisdictionTaxTypeId: formValue.orgJurisdictionTaxTypeId,
    taxCategory: formValue.taxCategory as TaxCategory,
    startDate: toIsoLocalDate(formValue.startDate!)
  })
}
