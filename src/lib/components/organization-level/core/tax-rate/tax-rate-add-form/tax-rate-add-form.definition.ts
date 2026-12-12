import {disabled, required, schema} from '@angular/forms/signals'
import {TaxCategory} from '../../../../../api/platform-level/tax-type/tax-category.enum'
import {CalculationMethod} from '../../../../../api/platform-level/tax-type/calculation-method.enum'
import {TaxRate} from '../../../../../api/organization-level/core/tax-rate/tax-rate.model'
import {toLocaleDateString} from '../../../../../utils/dates'

export namespace TaxRateAddFormDefinition {

  export interface TaxRateAddFormModel {
    orgJurisdictionTaxTypeId: string
    taxCategory: TaxCategory | ''
    appliesToWholeTransaction: boolean
    name: string
    ratePercentage: number | null
    rateFlatAmount: number | null
    startDate: Date | null
    endDate: Date | null
    calculationMethod: CalculationMethod | ''
  }

  export const fieldMap = new Map<keyof TaxRateAddFormModel, string>([
    ['orgJurisdictionTaxTypeId', 'Tax Type'],
    ['taxCategory', 'Tax Category'],
    ['name', 'Name'],
    ['ratePercentage', 'Rate Percentage'],
    ['rateFlatAmount', 'Flat Rate Amount'],
    ['startDate', 'Start Date'],
    ['endDate', 'End Date'],
  ])

  export const defaultFormModel: TaxRateAddFormModel = {
    orgJurisdictionTaxTypeId: '',
    taxCategory: TaxCategory.STANDARD,
    appliesToWholeTransaction: false,
    name: '',
    ratePercentage: null,
    rateFlatAmount: null,
    startDate: null,
    endDate: null,
    calculationMethod: '',
  }

  export const formSchema = schema<TaxRateAddFormModel>((path) => {
    required(path.orgJurisdictionTaxTypeId)
    required(path.taxCategory, {when: ({valueOf}) => !valueOf(path.appliesToWholeTransaction)})
    required(path.name)
    required(path.startDate)
    required(path.ratePercentage)
    required(path.rateFlatAmount)

    disabled(path.calculationMethod, {when: () => true})

    disabled(
      path.ratePercentage,
      {when: ({valueOf}) => valueOf(path.calculationMethod) !== CalculationMethod.PERCENTAGE}
    )

    disabled(
      path.rateFlatAmount,
      {when: ({valueOf}) => valueOf(path.calculationMethod) !== CalculationMethod.FLAT_PER_UNIT}
    )
  })

  export const convertToBackendModel = (formValue: TaxRateAddFormModel): Partial<TaxRate> => ({
    orgJurisdictionTaxTypeId: formValue.orgJurisdictionTaxTypeId,
    taxCategory: formValue.appliesToWholeTransaction ? undefined : formValue.taxCategory || undefined,
    name: formValue.name,
    ratePercentage: formValue.ratePercentage ?? undefined,
    rateFlatAmount: formValue.rateFlatAmount ?? undefined,
    startDate: toLocaleDateString(formValue.startDate) || undefined,
    endDate: toLocaleDateString(formValue.endDate) || undefined,
  })
}
