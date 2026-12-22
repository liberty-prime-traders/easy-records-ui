import {Component, computed, effect, inject, OnInit, output, signal, untracked} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
import {ButtonDirective} from 'primeng/button'
import {Checkbox} from 'primeng/checkbox'
import {DatePicker} from 'primeng/datepicker'
import {InputNumber} from 'primeng/inputnumber'
import {InputText} from 'primeng/inputtext'
import {Select} from 'primeng/select'
import {
  OrgTaxTypeCategoryService
} from '../../../../../api/organization-level/core/org-tax-type-category/org-tax-type-category.service'
import {OrgTaxTypeService} from '../../../../../api/organization-level/core/org-tax-type/org-tax-type.service'
import {TaxRateService} from '../../../../../api/organization-level/core/tax-rate/tax-rate.service'
import {CalculationMethod} from '../../../../../api/platform-level/tax-type/calculation-method.enum'
import {TaxCategory, TaxCategoryOptions} from '../../../../../api/platform-level/tax-type/tax-category.enum'
import {TaxTypeService} from '../../../../../api/platform-level/tax-type/tax-type.service'
import {getToday} from '../../../../../utils/dates'
import {BaseFormComponent} from '../../../../reusable/base-form.component'
import {FormActionsDirective} from '../../../../reusable/form-actions/form-actions.directive'
import {FormFeedbackComponent} from '../../../../reusable/form-actions/form-feedback.component'
import {ResetActionDirective} from '../../../../reusable/form-actions/reset-action.directive'
import {SaveActionDirective} from '../../../../reusable/form-actions/save-action.directive'
import {FormFieldComponent} from '../../../../reusable/form-field/form-field.component'
import {TaxRateAddFormDefinition} from './tax-rate-add-form.definition'

@Component({
  selector: 'esr-tax-rate-add-form',
  templateUrl: 'tax-rate-add-form.component.html',
  imports: [
    ButtonDirective,
    FormActionsDirective,
    FormFeedbackComponent,
    FormFieldComponent,
    FormField,
    InputText,
    InputNumber,
    Select,
    DatePicker,
    Checkbox,
    ResetActionDirective,
    SaveActionDirective
  ]
})
export class TaxRateAddFormComponent extends BaseFormComponent<TaxRateService> implements OnInit {

  private readonly taxRateService = inject(TaxRateService)
  private readonly taxTypeService = inject(TaxTypeService)
  private readonly orgTaxTypeService = inject(OrgTaxTypeService)
  private readonly orgTaxTypeCategoryService = inject(OrgTaxTypeCategoryService)
  protected override readonly apiService = this.taxRateService

  readonly taxRateCreated = output<void>()

  readonly formValue = signal<TaxRateAddFormDefinition.TaxRateAddFormModel>(TaxRateAddFormDefinition.defaultFormModel)
  readonly taxRateForm = form(this.formValue, TaxRateAddFormDefinition.formSchema)
  readonly fieldMap = TaxRateAddFormDefinition.fieldMap

  readonly orgJurisdictionTaxTypes = this.orgTaxTypeService.activeTaxTypes
  private readonly selectedOrgTaxTypeId = computed(() => this.formValue().orgJurisdictionTaxTypeId || undefined)
  private readonly selectedOrgTaxTypeCategories =
    this.orgTaxTypeCategoryService.selectForGroup(this.selectedOrgTaxTypeId)

  readonly taxCategoryOptions = computed(() => {
    const ratedTaxCategories = [TaxCategory.STANDARD, TaxCategory.REDUCED]
    const openTaxCategories = this.selectedOrgTaxTypeCategories()
      .filter(orgTaxTypeCategory => !orgTaxTypeCategory.endDate)
      .map(orgTaxTypeCategory => orgTaxTypeCategory.taxCategory)
    return TaxCategoryOptions.filter(option =>
      ratedTaxCategories.includes(option.value) && openTaxCategories.includes(option.value)
    )
  })
  readonly isPercentage = computed(() => this.formValue().calculationMethod === CalculationMethod.PERCENTAGE)
  readonly isFlatPerUnit = computed(() => this.formValue().calculationMethod === CalculationMethod.FLAT_PER_UNIT)

  readonly startDateMin = getToday()
  readonly endDateMin = computed(() => this.formValue().startDate)

  constructor() {
    super()
    effect(() => {
      const standardIsOffered = this.taxCategoryOptions().some(option => option.value === TaxCategory.STANDARD)
      const taxCategoryIsUnset = this.formValue().taxCategory === null
      if (standardIsOffered && taxCategoryIsUnset)
        untracked(() => this.formValue.update(v => ({...v, taxCategory: TaxCategory.STANDARD})))
    })
  }

  override ngOnInit() {
    super.ngOnInit()
    this.orgTaxTypeService.fetch()
    this.taxTypeService.fetch()
    this.orgTaxTypeCategoryService.loadAllOnce()
  }

  onOrgTaxTypeChange(selectedId: string) {
    const selected = this.orgTaxTypeService.selectForId(selectedId)
    const calculationMethod = this.taxTypeService.getCalculationMethodForTaxType(selected?.platformTaxId)
    this.formValue.update(v => ({
      ...v,
      taxCategory: null,
      calculationMethod,
      ratePercentage: null,
      rateFlatAmount: null,
    }))
  }

  resetForm() {
    this.taxRateForm().reset(TaxRateAddFormDefinition.defaultFormModel)
  }

  save() {
    const payload = TaxRateAddFormDefinition.convertToBackendModel(this.formValue())
    this.taxRateService.post(payload, {onSuccess: () => this.taxRateCreated.emit()})
  }
}
