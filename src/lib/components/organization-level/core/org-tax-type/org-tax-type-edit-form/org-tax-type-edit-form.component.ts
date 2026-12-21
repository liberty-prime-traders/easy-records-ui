import {Component, computed, effect, inject, Input, model, OnInit, output, signal, untracked} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {form, FormField} from '@angular/forms/signals'
import {TreeNode} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {Select} from 'primeng/select'
import {TreeSelect} from 'primeng/treeselect'
import {AccountTreesService} from '../../../../../api/organization-level/core/account-trees/account-trees.service'
import {Account} from '../../../../../api/organization-level/core/chart-of-accounts/account.model'
import {OrgTaxTypeStatus} from '../../../../../api/organization-level/core/org-tax-type/org-tax-type-status.enum'
import {OrgTaxType} from '../../../../../api/organization-level/core/org-tax-type/org-tax-type.model'
import {OrgTaxTypeService} from '../../../../../api/organization-level/core/org-tax-type/org-tax-type.service'
import {TaxRecoveryType} from '../../../../../api/platform-level/tax-type/tax-recovery-type.enum'
import {EnumToDropdownPipe} from '../../../../../utils/pipes/enum-to-dropdown.pipe'
import {LibertyTreeNode} from '../../../../../utils/types/liberty-tree-node'
import {BaseFormComponent} from '../../../../reusable/base-form.component'
import {FormActionsDirective} from '../../../../reusable/form-actions/form-actions.directive'
import {FormFeedbackComponent} from '../../../../reusable/form-actions/form-feedback.component'
import {ResetActionDirective} from '../../../../reusable/form-actions/reset-action.directive'
import {SaveActionDirective} from '../../../../reusable/form-actions/save-action.directive'
import {FormFieldComponent} from '../../../../reusable/form-field/form-field.component'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'
import {OrgTaxTypeEditFormDefinition} from './org-tax-type-edit-form.definition'

@Component({
  selector: 'esr-org-tax-type-edit-form',
  templateUrl: 'org-tax-type-edit-form.component.html',
  imports: [
    ButtonDirective,
    FormActionsDirective,
    FormFeedbackComponent,
    FormFieldComponent,
    ResetActionDirective,
    SaveActionDirective,
    LoadingContainerComponent,
    Select,
    FormField,
    EnumToDropdownPipe,
    TreeSelect,
    FormsModule
  ]
})
export class OrgTaxTypeEditFormComponent extends BaseFormComponent<OrgTaxTypeService> implements OnInit {

  private readonly orgJurisdictionTaxTypeService = inject(OrgTaxTypeService)
  private readonly accountTreesService = inject(AccountTreesService)
  protected override readonly apiService = this.orgJurisdictionTaxTypeService

  @Input()
  set orgJurisdictionTaxType(entity: OrgTaxType | null) {
    if (entity) {
      this.originalTaxType.set(entity)
      this.formValue.set(OrgTaxTypeEditFormDefinition.convertToFormModel(entity))
      this.selectedPayableNode.set(this.findOriginalPayableNode())
      this.selectedRecoverableNode.set(this.findOriginalRecoverableNode())
    }
  }

  readonly formValue = signal<OrgTaxTypeEditFormDefinition.EditFormModel>(
    OrgTaxTypeEditFormDefinition.defaultFormModel
  )

  readonly closed = output<void>()

  private readonly originalTaxType = signal<OrgTaxType | null>(null)
  readonly taxLabel = computed(() => this.originalTaxType()?.taxLabel)
  readonly editForm = form(this.formValue, OrgTaxTypeEditFormDefinition.formSchema)
  readonly fieldMap = OrgTaxTypeEditFormDefinition.fieldMap
  readonly OrgTaxTypeStatus = OrgTaxTypeStatus
  protected readonly TaxRecoveryType = TaxRecoveryType

  readonly payableAccounts = this.accountTreesService.payable
  readonly recoverableAccounts = this.accountTreesService.recoverable
  readonly accountTreesLoading = this.accountTreesService.selectLoading

  readonly selectedPayableNode = model<TreeNode<Account> | null>()
  readonly selectedRecoverableNode = model<TreeNode<Account> | null>()

  constructor() {
    super()
    // The row can expand before the account trees arrive, so its selected accounts are matched again once they do.
    effect(() => {
      this.payableAccounts()
      this.recoverableAccounts()
      untracked(() => {
        if (this.editForm().dirty()) return
        this.selectedPayableNode.set(this.findOriginalPayableNode())
        this.selectedRecoverableNode.set(this.findOriginalRecoverableNode())
      })
    })
  }

  override ngOnInit() {
    super.ngOnInit()
    this.accountTreesService.fetch()
  }

  onPayableChange() {
    const code = this.selectedPayableNode()?.key ?? ''
    if (code !== this.formValue().payableAccountCode) {
      this.formValue.update(v => ({...v, payableAccountCode: code}))
      this.editForm().markAsDirty()
    }
  }

  onRecoverableChange() {
    const code = this.selectedRecoverableNode()?.key ?? ''
    if (code !== this.formValue().recoverableAccountCode) {
      this.formValue.update(v => ({...v, recoverableAccountCode: code}))
      this.editForm().markAsDirty()
    }
  }

  resetForm() {
    this.selectedPayableNode.set(this.findOriginalPayableNode())
    this.selectedRecoverableNode.set(this.findOriginalRecoverableNode())
    this.editForm().reset(OrgTaxTypeEditFormDefinition.convertToFormModel(this.originalTaxType()))
  }

  private findOriginalPayableNode(): TreeNode<Account> | null {
    return LibertyTreeNode.findNode(this.originalTaxType()?.payableAccountCode, this.payableAccounts())
  }

  private findOriginalRecoverableNode(): TreeNode<Account> | null {
    return LibertyTreeNode.findNode(this.originalTaxType()?.recoverableAccountCode, this.recoverableAccounts())
  }

  save() {
    this.orgJurisdictionTaxTypeService.put(
      OrgTaxTypeEditFormDefinition.convertToBackendModel(this.formValue())
    )
  }

}
