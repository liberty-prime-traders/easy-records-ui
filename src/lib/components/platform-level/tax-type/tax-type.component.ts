import {Component, inject} from '@angular/core'
import {TableModule} from 'primeng/table'
import {TaxTypeService} from '../../../api/platform-level/tax-type/tax-type.service'
import {JoinEnumPipe} from '../../../utils/pipes/join-enum.pipe'
import {NullSafePipe} from '../../../utils/pipes/null-safe.pipe'
import {PrettifyEnumPipe} from '../../../utils/pipes/prettify-enum.pipe'
import {AutoStretchDirective} from '../../reusable/auto-stretch.directive'
import {EmptyRowComponent} from '../../reusable/empty-row/empty-row.component'
import {GridFilterComponent} from '../../reusable/grid-filter/grid-filter.component'
import {BaseGridComponent} from '../../reusable/base-grid.component'

@Component({
  selector: 'esr-tax-type',
  templateUrl: 'tax-type.component.html',
  imports: [
    TableModule,
    NullSafePipe,
    GridFilterComponent,
    EmptyRowComponent,
    AutoStretchDirective,
    JoinEnumPipe,
    PrettifyEnumPipe
  ]
})
export class TaxTypeComponent extends BaseGridComponent<TaxTypeService> {
  private readonly taxTypeService = inject(TaxTypeService)
  readonly apiService = this.taxTypeService

  readonly taxTypes = this.taxTypeService.selectAll
}
