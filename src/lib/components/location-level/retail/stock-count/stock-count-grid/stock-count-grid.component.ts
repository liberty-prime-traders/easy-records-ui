import {AsyncPipe, DatePipe} from '@angular/common'
import {Component, inject, input, output} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {ProgressBar} from 'primeng/progressbar'
import {TableModule} from 'primeng/table'
import {Tag} from 'primeng/tag'
import {StockCountStatus} from '../../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {StockCount} from '../../../../../api/location-level/retail/stock-count/stock-count.model'
import {PluralPipe} from '../../../../../utils/pipes/plural.pipe'
import {PrettifyEnumPipe} from '../../../../../utils/pipes/prettify-enum.pipe'
import {ScreenSizeService} from '../../../../../utils/services/screen-size.service'
import {StockCountStatusSeverityPipe} from '../stock-count-status-severity.pipe'

@Component({
  selector: 'esr-stock-count-grid',
  templateUrl: 'stock-count-grid.component.html',
  imports: [AsyncPipe, ButtonDirective, DatePipe, PluralPipe, ProgressBar, PrettifyEnumPipe, StockCountStatusSeverityPipe, TableModule, Tag]
})
export class StockCountGridComponent {
  private readonly screenSizeService = inject(ScreenSizeService)
  readonly isTabletOrSmaller$ = this.screenSizeService.isTabletOrSmaller$
  readonly counts = input.required<StockCount[]>()
  readonly countSelected = output<StockCount>()
  readonly StockCountStatus = StockCountStatus

  progress(count: StockCount): number {
    return count.lineCount === 0 ? 0 : Math.round(count.countedLineCount / count.lineCount * 100)
  }
}
