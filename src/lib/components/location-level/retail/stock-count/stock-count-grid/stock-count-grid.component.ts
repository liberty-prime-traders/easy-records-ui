import {DatePipe} from '@angular/common'
import {Component, input, output} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {TableModule} from 'primeng/table'
import {Tag} from 'primeng/tag'
import {StockCount} from '../../../../../api/location-level/retail/stock-count/stock-count.model'

@Component({
  selector: 'esr-stock-count-grid',
  templateUrl: 'stock-count-grid.component.html',
  imports: [ButtonDirective, DatePipe, TableModule, Tag]
})
export class StockCountGridComponent {
  readonly counts = input.required<StockCount[]>()
  readonly countSelected = output<StockCount>()

  countedProducts(count: StockCount): number {
    return count.lines.filter(line => line.storageCountedQuantity !== null).length
  }
}
