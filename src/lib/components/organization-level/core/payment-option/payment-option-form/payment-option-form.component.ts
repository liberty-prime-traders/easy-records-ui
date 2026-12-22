import {NgClass} from '@angular/common'
import {Component, computed, inject, Input, model, OnInit, output, signal} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {form, FormField} from '@angular/forms/signals'
import {omit} from 'lodash-es'
import {TreeNode} from 'primeng/api'
import {Checkbox} from 'primeng/checkbox'
import {InputText} from 'primeng/inputtext'
import {TreeSelect} from 'primeng/treeselect'
import {AccountTreesService} from '../../../../../api/organization-level/core/account-trees/account-trees.service'
import {Account} from '../../../../../api/organization-level/core/chart-of-accounts/account.model'
import {PaymentOption} from '../../../../../api/organization-level/core/payment-option/payment-option.model.'
import {PaymentOptionService} from '../../../../../api/organization-level/core/payment-option/payment-option.service'
import {ModuleService} from '../../../../../utils/access/module.service'
import {Module} from '../../../../../api/platform-level/organization/module.enum'
import {LibertyTreeNode} from '../../../../../utils/types/liberty-tree-node'
import {BaseFormComponent} from '../../../../reusable/base-form.component'
import {FormButtonsComponent} from '../../../../reusable/form-buttons/form-buttons.component'
import {FormFieldComponent} from '../../../../reusable/form-field/form-field.component'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'
import {PaymentOptionFormDefinition} from './payment-option-form.definition'

@Component({
  selector: 'esr-payment-option-form',
  templateUrl: 'payment-option-form.component.html',
  imports: [
    FormButtonsComponent,
    FormFieldComponent,
    FormField,
    Checkbox,
    InputText,
    TreeSelect,
    FormsModule,
    NgClass,
    LoadingContainerComponent
  ]
})
export class PaymentOptionFormComponent extends BaseFormComponent<PaymentOptionService> implements OnInit {

  private readonly paymentOptionService = inject(PaymentOptionService)
  private readonly accountTreesService = inject(AccountTreesService)
  private readonly moduleService = inject(ModuleService)
  protected override readonly apiService = this.paymentOptionService

  readonly paymentOptionCreated = output<void>()

  @Input()
  set paymentOption(entity: PaymentOption | null) {
    if (entity) {
      this.originalPaymentOption.set(entity)
      this.formValue.set(PaymentOptionFormDefinition.convertToFormModel(entity))
      this.linkedAccount.set(this.findOriginalLinkedAccount())
    }
  }

  readonly originalPaymentOption = signal<PaymentOption | undefined>(undefined)
  readonly formValue = signal<PaymentOptionFormDefinition.PaymentOptionFormModel>(
    PaymentOptionFormDefinition.defaultFormModel
  )

  readonly paymentOptionForm = form(this.formValue, PaymentOptionFormDefinition.formSchema)
  readonly fieldMap = PaymentOptionFormDefinition.fieldMap

  readonly linkedAccount = model<TreeNode<Account> | null>()
  readonly isAccountingActive = computed(() => this.moduleService.has(Module.ACCOUNTING))
  readonly isSalesHeldAtAnyLocation = computed(() => this.moduleService.isHeldAtAnyLocation(Module.SALES))
  readonly paymentMethodTrees = this.accountTreesService.paymentMethods
  readonly accountTreesLoading = this.accountTreesService.selectLoading

  override ngOnInit() {
    super.ngOnInit()
    if (this.isAccountingActive()) {
      this.accountTreesService.fetchRequest({
        callbacks: {onSuccess: () => this.linkedAccount.set(this.findOriginalLinkedAccount())}
      })
    }
  }

  onAccountChange() {
    const code = this.linkedAccount()?.key ?? ''
    if (code !== this.formValue().accountCode) {
      this.formValue.update(v => ({...v, accountCode: code}))
      this.paymentOptionForm().markAsDirty()
    }
  }

  resetForm() {
    this.paymentOptionForm().reset(PaymentOptionFormDefinition.convertToFormModel(this.originalPaymentOption()))
    this.linkedAccount.set(this.findOriginalLinkedAccount())
  }

  upsertPaymentOption() {
    let payload = PaymentOptionFormDefinition.convertToBackendModel(this.formValue())
    if (!this.isSalesHeldAtAnyLocation()) {
      payload = omit(payload, 'acceptedAtPointOfSale')
    }
    if (payload.id) {
      this.paymentOptionService.put(payload)
    } else {
      this.paymentOptionService.post(payload, {onSuccess: () => this.paymentOptionCreated.emit()})
    }
  }

  deletePaymentOption() {
    this.paymentOptionService.delete(this.originalPaymentOption()?.id)
  }

  private findOriginalLinkedAccount(): TreeNode<Account> | null {
    return LibertyTreeNode.findNode(this.originalPaymentOption()?.accountCode, this.paymentMethodTrees())
  }

}
