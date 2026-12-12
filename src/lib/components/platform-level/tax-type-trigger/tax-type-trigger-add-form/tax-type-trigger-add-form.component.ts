import {PaidByOptions} from '../../../../api/platform-level/tax-type/paid-by.enum'
import {Component, computed, inject, OnInit, output, signal} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
import {DatePicker} from 'primeng/datepicker'
import {Select} from 'primeng/select'
import {chargesSomeone, TaxTriggerOptions} from '../../../../api/platform-level/tax-type/tax-trigger.enum'
import {TaxTypeService} from '../../../../api/platform-level/tax-type/tax-type.service'
import {TaxTypeTriggerService} from '../../../../api/platform-level/tax-type-trigger/tax-type-trigger.service'
import {BaseFormComponent} from '../../../reusable/base-form.component'
import {FormButtonsComponent} from '../../../reusable/form-buttons/form-buttons.component'
import {FormFieldComponent} from '../../../reusable/form-field/form-field.component'
import {TaxTypeTriggerAddFormDefinition} from './tax-type-trigger-add-form.definition'

@Component({
  selector: 'esr-tax-type-trigger-add-form',
  templateUrl: 'tax-type-trigger-add-form.component.html',
  imports: [FormButtonsComponent, FormFieldComponent, FormField, Select, DatePicker]
})
export class TaxTypeTriggerAddFormComponent extends BaseFormComponent<TaxTypeTriggerService> implements OnInit {

  private readonly taxTypeTriggerService = inject(TaxTypeTriggerService)
  private readonly taxTypeService = inject(TaxTypeService)
  protected override readonly apiService = this.taxTypeTriggerService

  readonly taxTypeTriggerCreated = output<void>()

  readonly formValue = signal<TaxTypeTriggerAddFormDefinition.TaxTypeTriggerAddFormModel>(
    TaxTypeTriggerAddFormDefinition.defaultFormModel
  )
  readonly triggerForm = form(this.formValue, TaxTypeTriggerAddFormDefinition.formSchema)
  readonly fieldMap = TaxTypeTriggerAddFormDefinition.fieldMap

  readonly taxTypes = this.taxTypeService.selectAll
  readonly TaxTriggerOptions = TaxTriggerOptions
  readonly paidByOptions = PaidByOptions
  readonly payerAnswerVisible = computed(() => chargesSomeone(this.formValue().trigger))
  readonly endDateMin = computed(() => this.formValue().startDate)

  override ngOnInit() {
    super.ngOnInit()
    this.taxTypeService.fetch()
  }

  resetForm() {
    this.triggerForm().reset(TaxTypeTriggerAddFormDefinition.defaultFormModel)
  }

  save() {
    const payload = TaxTypeTriggerAddFormDefinition.convertToBackendModel(this.formValue())
    this.taxTypeTriggerService.post(payload, {
      onSuccess: () => {
        // The service may have ended an earlier row, so the grid reloads rather than adding one row.
        this.taxTypeTriggerService.refetch()
        this.taxTypeTriggerCreated.emit()
      }
    })
  }
}
