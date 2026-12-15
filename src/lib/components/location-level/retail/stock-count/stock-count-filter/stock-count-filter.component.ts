import {Component, input, output} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {InputText} from 'primeng/inputtext'
import {Select} from 'primeng/select'
import {StockCountStatus} from '../../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {PrettifyEnumPipe} from '../../../../../utils/pipes/prettify-enum.pipe'
import {toSelectItems} from '../../../../../utils/types/select-item.type'

@Component({
  selector: 'esr-stock-count-filter',
  templateUrl: 'stock-count-filter.component.html',
  imports: [FormsModule, InputText, Select]
})
export class StockCountFilterComponent {
  readonly search = input('')
  readonly status = input<'ALL' | StockCountStatus>('ALL')
  readonly searchChange = output<string>()
  readonly statusChange = output<'ALL' | StockCountStatus>()

  readonly statusOptions = [
    {label: 'All', value: 'ALL' as const},
    ...toSelectItems(Object.values(StockCountStatus), {
      itemLabelBy: value => PrettifyEnumPipe.prototype.transform(value),
      itemValueBy: value => value
    })
  ]

  onSearch(event: Event): void {
    this.searchChange.emit((event.target as HTMLInputElement).value)
  }
}
