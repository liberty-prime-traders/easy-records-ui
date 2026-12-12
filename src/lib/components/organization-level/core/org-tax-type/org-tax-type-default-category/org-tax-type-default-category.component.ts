import {Component, computed, inject, input, OnInit, signal} from '@angular/core'
import {DatePipe} from '@angular/common'
import {form, FormField} from '@angular/forms/signals'
import {ButtonDirective} from 'primeng/button'
import {DatePicker} from 'primeng/datepicker'
import {Panel} from 'primeng/panel'
import {Select} from 'primeng/select'
import {Tag} from 'primeng/tag'
import {TableModule} from 'primeng/table'
import {DefaultCategoryStatus} from '../../../../../api/organization-level/core/org-tax-type-default-category/default-category-status.enum'
import {OrgTaxType} from '../../../../../api/organization-level/core/org-tax-type/org-tax-type.model'
import {OrgTaxTypeCategoryService} from '../../../../../api/organization-level/core/org-tax-type-category/org-tax-type-category.service'
import {OrgTaxTypeDefaultCategoryService} from '../../../../../api/organization-level/core/org-tax-type-default-category/org-tax-type-default-category.service'
import {TaxApplicationLevel} from '../../../../../api/platform-level/tax-type/tax-application-level.enum'
import {TaxCategoryOptions} from '../../../../../api/platform-level/tax-type/tax-category.enum'
import {CurrentRateLabelPipe} from '../../../../../utils/pipes/current-rate-label.pipe'
import {NullSafePipe} from '../../../../../utils/pipes/null-safe.pipe'
import {BaseFormComponent} from '../../../../reusable/base-form.component'
import {FormFeedbackComponent} from '../../../../reusable/form-actions/form-feedback.component'
import {FormActionsDirective} from '../../../../reusable/form-actions/form-actions.directive'
import {ResetActionDirective} from '../../../../reusable/form-actions/reset-action.directive'
import {SaveActionDirective} from '../../../../reusable/form-actions/save-action.directive'
import {FormFieldComponent} from '../../../../reusable/form-field/form-field.component'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'
import {PrettifyEnumPipe} from '../../../../../utils/pipes/prettify-enum.pipe'
import {TaxCategoryUsedByLabelPipe} from '../../../../../utils/pipes/tax-category-used-by-label.pipe'
import {OrgTaxTypeDefaultCategoryDefinition} from './org-tax-type-default-category.definition'

const labelFor = (taxCategory: string): string => TaxCategoryOptions.find(option => option.value === taxCategory)?.label ?? taxCategory

@Component({
  selector: 'esr-org-tax-type-default-category',
  templateUrl: 'org-tax-type-default-category.component.html',
  imports: [
    ButtonDirective,
    CurrentRateLabelPipe,
    DatePicker,
    DatePipe,
    FormField,
    FormActionsDirective,
    FormFeedbackComponent,
    FormFieldComponent,
    LoadingContainerComponent,
    Panel,
    PrettifyEnumPipe,
    ResetActionDirective,
    SaveActionDirective,
    Select,
    TableModule,
    Tag,
    NullSafePipe,
    TaxCategoryUsedByLabelPipe
  ]
})
export class OrgTaxTypeDefaultCategoryComponent extends BaseFormComponent<OrgTaxTypeDefaultCategoryService> implements OnInit {

  protected override readonly apiService = inject(OrgTaxTypeDefaultCategoryService)
  private readonly orgTaxTypeCategoryService = inject(OrgTaxTypeCategoryService)

  readonly orgTaxType = input.required<OrgTaxType>()

  readonly orgJurisdictionTaxTypeId = computed(() => this.orgTaxType().id)
  readonly appliesToWholeTransaction = computed(() => this.orgTaxType().taxApplicationLevel === TaxApplicationLevel.TRANSACTION)
  readonly orgTaxTypeCategories = this.orgTaxTypeCategoryService.selectForGroup(this.orgJurisdictionTaxTypeId)
  readonly changing = signal(false)
  readonly fieldMap = OrgTaxTypeDefaultCategoryDefinition.fieldMap
  readonly history = this.apiService.selectForGroup(this.orgJurisdictionTaxTypeId)
  readonly formValue = signal(OrgTaxTypeDefaultCategoryDefinition.defaultFormModel(''))
  readonly defaultCategoryForm = form(this.formValue, OrgTaxTypeDefaultCategoryDefinition.formSchema)

  readonly taxCategoryOptions = computed(() =>
    this.orgTaxTypeCategories()
      .filter(orgTaxTypeCategory => orgTaxTypeCategory.offered && !orgTaxTypeCategory.endDate)
      .map(orgTaxTypeCategory => ({value: orgTaxTypeCategory.taxCategory, label: labelFor(orgTaxTypeCategory.taxCategory)}))
  )

  readonly onlySupportedTaxCategoryLabel = computed(() => {
    const supportedTaxCategories = this.orgTaxType().supportedTaxCategories ?? []
    return supportedTaxCategories.length === 1 ? labelFor(supportedTaxCategories[0]) : null
  })

  readonly currentTaxCategories = computed(() =>
    this.orgTaxTypeCategories().filter(orgTaxTypeCategory => !orgTaxTypeCategory.endDate)
  )

  readonly defaultRateIsMissing = computed(() =>
    this.history().some(row => row.status === DefaultCategoryStatus.CURRENT && row.rateIsMissing)
  )

  override ngOnInit() {
    super.ngOnInit()
    this.apiService.loadAllOnce()
    this.orgTaxTypeCategoryService.loadAllOnce()
    this.resetForm()
  }

  resetForm() {
    this.formValue.set(OrgTaxTypeDefaultCategoryDefinition.defaultFormModel(String(this.orgJurisdictionTaxTypeId())))
  }

  saveDefault() {
    this.apiService.changeDefault(
      OrgTaxTypeDefaultCategoryDefinition.convertToBackendModel(this.formValue()),
      {
        onSuccess: () => {
          this.resetForm()
          this.changing.set(false)
          this.orgTaxTypeCategoryService.refreshAll()
        }
      }
    )
  }
}
