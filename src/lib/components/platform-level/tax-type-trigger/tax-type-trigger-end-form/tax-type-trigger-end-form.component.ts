import {DatePipe} from '@angular/common'
import {Component, computed, inject, Input, output, signal} from '@angular/core'
import {form, FormField, required, schema} from '@angular/forms/signals'
import {DatePicker} from 'primeng/datepicker'
import {TaxTypeTrigger} from '../../../../api/platform-level/tax-type-trigger/tax-type-trigger.model'
import {TaxTypeTriggerService} from '../../../../api/platform-level/tax-type-trigger/tax-type-trigger.service'
import {PrettifyEnumPipe} from '../../../../utils/pipes/prettify-enum.pipe'
import {toLocaleDate, toLocaleDateString} from '../../../../utils/dates'
import {BaseFormComponent} from '../../../reusable/base-form.component'
import {FormButtonsComponent} from '../../../reusable/form-buttons/form-buttons.component'
import {FormFieldComponent} from '../../../reusable/form-field/form-field.component'

interface EndFormModel {
  endDate: Date | null
}

@Component({
  selector: 'esr-tax-type-trigger-end-form',
  templateUrl: 'tax-type-trigger-end-form.component.html',
  imports: [FormButtonsComponent, FormFieldComponent, FormField, DatePicker, DatePipe, PrettifyEnumPipe]
})
export class TaxTypeTriggerEndFormComponent extends BaseFormComponent<TaxTypeTriggerService> {

  private readonly taxTypeTriggerService = inject(TaxTypeTriggerService)
  protected override readonly apiService = this.taxTypeTriggerService

  readonly ended = output<void>()

  readonly row = signal<TaxTypeTrigger | undefined>(undefined)

  @Input({required: true})
  set taxTypeTrigger(taxTypeTrigger: TaxTypeTrigger) {
    this.row.set(taxTypeTrigger)
    this.formValue.set({endDate: toLocaleDate(taxTypeTrigger.endDate)})
  }

  readonly formValue = signal<EndFormModel>({endDate: null})
  readonly endForm = form(this.formValue, schema<EndFormModel>((path) => required(path.endDate)))
  readonly fieldMap = new Map<keyof EndFormModel, string>([['endDate', 'End Date']])
  readonly endDateMin = computed(() => toLocaleDate(this.row()?.startDate))
  readonly alreadyEnded = computed(() => !!this.row()?.endDate)

  resetForm() {
    this.endForm().reset({endDate: toLocaleDate(this.row()?.endDate)})
  }

  save() {
    const rowId = this.row()?.id
    if (!rowId) return
    this.taxTypeTriggerService.put(
      {id: rowId, endDate: toLocaleDateString(this.formValue().endDate)},
      {
        onSuccess: () => {
          this.taxTypeTriggerService.refetch()
          this.ended.emit()
        }
      }
    )
  }
}
