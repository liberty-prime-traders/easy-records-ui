import {Component, computed, input, output} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {MenuItem} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {DatePicker} from 'primeng/datepicker'
import {Message} from 'primeng/message'
import {ToggleSwitch} from 'primeng/toggleswitch'
import {BreadcrumbComponent} from '../../../../reusable/breadcrumb/breadcrumb.component'
import {FormFieldLayout} from '../../../../reusable/form-field/form-field-layout'
import {FormFieldComponent} from '../../../../reusable/form-field/form-field.component'

@Component({
  selector: 'esr-stock-count-form',
  templateUrl: 'stock-count-form.component.html',
  imports: [BreadcrumbComponent, ButtonDirective, DatePicker, FormFieldComponent, FormsModule, Message, ToggleSwitch]
})
export class StockCountFormComponent {
  readonly breadcrumbItems = input<MenuItem[]>([])
  readonly countDate = input.required<string>()
  readonly blind = input.required<boolean>()
  readonly draft = input(false)
  readonly countDateChange = output<string>()
  readonly blindChange = output<boolean>()
  readonly start = output()
  readonly saveDraft = output()
  readonly cancel = output()
  readonly dateValue = computed(() => new Date(`${this.countDate()}T00:00:00`))

  readonly FormFieldLayout = FormFieldLayout

  onDateSelected(value: Date): void {
    const year = value.getFullYear()
    const month = String(value.getMonth() + 1).padStart(2, '0')
    const day = String(value.getDate()).padStart(2, '0')
    this.countDateChange.emit(`${year}-${month}-${day}`)
  }
}
