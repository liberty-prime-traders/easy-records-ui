import {AsyncPipe, DatePipe} from '@angular/common'
import {Component, inject, input, output} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {TableModule} from 'primeng/table'
import {Tag} from 'primeng/tag'
import {StockCount} from '../../../../../api/location-level/retail/stock-count/stock-count.model'
import {StockCountStatus} from '../../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {ScreenSizeService} from '../../../../../utils/services/screen-size.service'

@Component({
  selector: 'esr-stock-count-grid',
  templateUrl: 'stock-count-grid.component.html',
  imports: [AsyncPipe, ButtonDirective, DatePipe, TableModule, Tag]
})
export class StockCountGridComponent {
  private readonly screenSizeService = inject(ScreenSizeService)
  readonly isMobileNavigation$ = this.screenSizeService.isMobileNavigation$
  readonly counts = input.required<StockCount[]>()
  readonly countSelected = output<StockCount>()
  readonly StockCountStatus = StockCountStatus

  countedProducts(count: StockCount): number {
    return count.lines.filter(line => line.storageCountedQuantity !== null).length
  }
}
