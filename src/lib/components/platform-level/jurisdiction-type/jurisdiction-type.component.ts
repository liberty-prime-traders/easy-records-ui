import {Component, inject} from '@angular/core'
import {TableModule} from 'primeng/table'
import {JurisdictionTypeService} from '../../../api/platform-level/jurisdiction-type/jurisdiction-type.service'
import {NullSafePipe} from '../../../utils/pipes/null-safe.pipe'
import {AutoStretchDirective} from '../../reusable/auto-stretch.directive'
import {EmptyRowComponent} from '../../reusable/empty-row/empty-row.component'
import {GridFilterComponent} from '../../reusable/grid-filter/grid-filter.component'
import {BaseGridComponent} from '../../reusable/base-grid.component'

@Component({
  selector: 'esr-jurisdiction-type',
  templateUrl: 'jurisdiction-type.component.html',
  imports: [
    TableModule,
    NullSafePipe,
    GridFilterComponent,
    EmptyRowComponent,
    AutoStretchDirective
  ]
})
export class JurisdictionTypeComponent extends BaseGridComponent<JurisdictionTypeService> {
  private readonly jurisdictionTypeService = inject(JurisdictionTypeService)
  readonly apiService = this.jurisdictionTypeService

  readonly jurisdictionTypes = this.jurisdictionTypeService.selectAll
}
