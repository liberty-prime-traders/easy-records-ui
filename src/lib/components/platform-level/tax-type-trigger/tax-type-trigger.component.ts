import {DatePipe, NgClass} from '@angular/common'
import {Component, computed, inject, OnInit, signal} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {ButtonDirective} from 'primeng/button'
import {Select} from 'primeng/select'
import {TableModule} from 'primeng/table'
import {chargesSomeone} from '../../../api/platform-level/tax-type/tax-trigger.enum'
import {TaxTypeService} from '../../../api/platform-level/tax-type/tax-type.service'
import {TaxTypeTrigger} from '../../../api/platform-level/tax-type-trigger/tax-type-trigger.model'
import {TaxTypeTriggerService} from '../../../api/platform-level/tax-type-trigger/tax-type-trigger.service'
import {NullSafePipe} from '../../../utils/pipes/null-safe.pipe'
import {PrettifyEnumPipe} from '../../../utils/pipes/prettify-enum.pipe'
import {AutoStretchDirective} from '../../reusable/auto-stretch.directive'
import {EmptyRowComponent} from '../../reusable/empty-row/empty-row.component'
import {GridWithAddButtonComponent} from '../../reusable/grid-with-add-button.component'
import {NewFormCancelButtonComponent} from '../../reusable/new-form-cancel-button.component'
import {TaxTypeTriggerAddFormComponent} from './tax-type-trigger-add-form/tax-type-trigger-add-form.component'
import {TaxTypeTriggerEndFormComponent} from './tax-type-trigger-end-form/tax-type-trigger-end-form.component'

@Component({
  selector: 'esr-tax-type-trigger',
  templateUrl: 'tax-type-trigger.component.html',
  imports: [
    TableModule,
    NullSafePipe,
    ButtonDirective,
    EmptyRowComponent,
    NgClass,
    AutoStretchDirective,
    PrettifyEnumPipe,
    NewFormCancelButtonComponent,
    TaxTypeTriggerAddFormComponent,
    TaxTypeTriggerEndFormComponent,
    DatePipe,
    Select,
    FormsModule
  ]
})
export class TaxTypeTriggerComponent extends GridWithAddButtonComponent<TaxTypeTriggerService> implements OnInit {
  private readonly taxTypeTriggerService = inject(TaxTypeTriggerService)
  private readonly taxTypeService = inject(TaxTypeService)
  readonly apiService = this.taxTypeTriggerService

  readonly taxTypes = this.taxTypeService.selectAll
  readonly taxTypeFilter = signal<string | null>(null)
  readonly taxTypeTriggers = computed<TaxTypeTrigger[]>(() => {
    const filter = this.taxTypeFilter()
    const rows = this.taxTypeTriggerService.selectAll()
    return filter ? rows.filter(row => row.taxTypeId === filter) : rows
  })

  readonly chargesSomeone = chargesSomeone

  ngOnInit() {
    this.taxTypeService.fetch()
    this.taxTypeTriggerService.fetch()
  }
}
