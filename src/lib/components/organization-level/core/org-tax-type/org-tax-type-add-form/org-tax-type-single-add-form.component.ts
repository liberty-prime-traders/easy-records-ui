import {Component, computed, inject, OnInit, output, signal} from '@angular/core'
import {form} from '@angular/forms/signals'
import {FormsModule} from '@angular/forms'
import {TreeNode} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {RadioButton} from 'primeng/radiobutton'
import {TreeSelect} from 'primeng/treeselect'
import {AccountTreesService} from '../../../../../api/organization-level/core/account-trees/account-trees.service'
import {
  AvailableTaxTypesService
} from '../../../../../api/organization-level/core/available-tax-types/available-tax-types.service'
import {OrgTaxTypeService} from '../../../../../api/organization-level/core/org-tax-type/org-tax-type.service'
import {AvailableTaxType} from '../../../../../api/organization-level/core/available-tax-types/available-tax-type.model'
import {taxCategoryOptionsFor} from '../../../../../api/platform-level/tax-type/tax-category.enum'
import {TaxRecoveryType} from '../../../../../api/platform-level/tax-type/tax-recovery-type.enum'
import {BaseFormComponent} from '../../../../reusable/base-form.component'
import {FormFeedbackComponent} from '../../../../reusable/form-actions/form-feedback.component'
import {FormActionsDirective} from '../../../../reusable/form-actions/form-actions.directive'
import {ResetActionDirective} from '../../../../reusable/form-actions/reset-action.directive'
import {SaveActionDirective} from '../../../../reusable/form-actions/save-action.directive'
import {FormFieldComponent} from '../../../../reusable/form-field/form-field.component'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'
import {OrgTaxTypeAddFormDefinition} from './org-tax-type-add-form.definition'

@Component({
  selector: 'esr-org-tax-type-single-add-form',
  templateUrl: 'org-tax-type-single-add-form.component.html',
  imports: [
    ButtonDirective,
    FormActionsDirective,
    FormFeedbackComponent,
    FormFieldComponent,
    FormsModule,
    LoadingContainerComponent,
    RadioButton,
    ResetActionDirective,
    SaveActionDirective,
    TreeSelect
  ]
})
export class OrgTaxTypeSingleAddFormComponent extends BaseFormComponent<OrgTaxTypeService> implements OnInit {

  protected override readonly apiService = inject(OrgTaxTypeService)
  private readonly availableTaxTypesService = inject(AvailableTaxTypesService)
  private readonly accountTreesService = inject(AccountTreesService)

  readonly allSaved = output<void>()

  readonly availableTaxTypes = this.availableTaxTypesService.selectAll
  readonly taxTypeTreeIsLoading = this.availableTaxTypesService.selectLoading
  readonly payableAccounts = this.accountTreesService.payable
  readonly recoverableAccounts = this.accountTreesService.recoverable
  readonly accountTreesLoading = this.accountTreesService.selectLoading
  readonly orgTaxTypesLoading = this.apiService.selectLoading
  readonly dependenciesLoading = computed(() =>
    this.orgTaxTypesLoading() || this.taxTypeTreeIsLoading() || this.accountTreesLoading()
  )

  readonly fieldMap = OrgTaxTypeAddFormDefinition.fieldMap

  readonly selectedTaxTypeNode = signal<TreeNode<AvailableTaxType> | null>(null)
  readonly selectedPayableNode = signal<TreeNode | null>(null)
  readonly selectedRecoverableNode = signal<TreeNode | null>(null)

  readonly formValue = signal(OrgTaxTypeAddFormDefinition.defaultFormModel())
  readonly addForm = form(this.formValue, OrgTaxTypeAddFormDefinition.formSchema)
  readonly taxCategoryOptions = computed(() => taxCategoryOptionsFor(this.formValue().supportedTaxCategories))
  readonly recoverableAccountVisible = computed(() => this.formValue().taxRecoveryType === TaxRecoveryType.RECOVERABLE)
  readonly taxCategoryChoiceVisible = computed(() =>
    OrgTaxTypeAddFormDefinition.needsTaxCategoryChoice(this.formValue().supportedTaxCategories)
  )

  override ngOnInit() {
    super.ngOnInit()
    this.availableTaxTypesService.refetch()
    this.accountTreesService.fetch()
  }

  onTaxTypeChange(taxTypeNode: TreeNode<AvailableTaxType> | null) {
    this.selectedTaxTypeNode.set(taxTypeNode)
    const isRecoverable = taxTypeNode?.data?.taxRecoveryType === TaxRecoveryType.RECOVERABLE
    if (!isRecoverable) this.selectedRecoverableNode.set(null)
    this.formValue.update(current => ({
      ...OrgTaxTypeAddFormDefinition.applyAvailableTaxType(current, taxTypeNode?.data),
      jurisdictionTaxTypeId: taxTypeNode?.key ?? '',
      recoverableAccountCode: isRecoverable ? current.recoverableAccountCode : ''
    }))
    this.addForm().markAsDirty()
  }

  onPayableChange(payableNode: TreeNode | null) {
    this.selectedPayableNode.set(payableNode)
    this.formValue.update(current => ({...current, payableAccountCode: payableNode?.key ?? ''}))
    this.addForm().markAsDirty()
  }

  onRecoverableChange(recoverableNode: TreeNode | null) {
    this.selectedRecoverableNode.set(recoverableNode)
    this.formValue.update(current => ({...current, recoverableAccountCode: recoverableNode?.key ?? ''}))
    this.addForm().markAsDirty()
  }

  onTaxCategoryChange(taxCategory: OrgTaxTypeAddFormDefinition.FormModel['defaultTaxCategory']) {
    this.formValue.update(current => ({...current, defaultTaxCategory: taxCategory}))
    this.addForm().markAsDirty()
  }

  resetForm() {
    this.selectedTaxTypeNode.set(null)
    this.selectedPayableNode.set(null)
    this.selectedRecoverableNode.set(null)
    this.addForm().reset(OrgTaxTypeAddFormDefinition.defaultFormModel())
  }

  saveTaxType() {
    const payload = [OrgTaxTypeAddFormDefinition.convertToBackendModel(this.formValue())]
    this.apiService.post(payload, {onSuccess: () => this.allSaved.emit()})
  }
}
