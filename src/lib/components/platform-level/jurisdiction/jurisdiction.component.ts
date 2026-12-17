import {Component, inject, OnInit} from '@angular/core'
import {TableModule} from 'primeng/table'
import {JurisdictionService} from '../../../api/platform-level/jurisdiction/jurisdiction.service'
import {TaxTypeService} from '../../../api/platform-level/tax-type/tax-type.service'
import {NullSafePipe} from '../../../utils/pipes/null-safe.pipe'
import {TaxTypeNamesPipe} from '../../../utils/pipes/tax-type-names.pipe'
import {AutoStretchDirective} from '../../reusable/auto-stretch.directive'
import {EmptyRowComponent} from '../../reusable/empty-row/empty-row.component'
import {GridFilterComponent} from '../../reusable/grid-filter/grid-filter.component'
import {BaseGridComponent} from '../../reusable/base-grid.component'

@Component({
  selector: 'esr-jurisdiction',
  templateUrl: 'jurisdiction.component.html',
  imports: [
    TableModule,
    NullSafePipe,
    GridFilterComponent,
    EmptyRowComponent,
    AutoStretchDirective,
    TaxTypeNamesPipe
  ]
})
export class JurisdictionComponent extends BaseGridComponent<JurisdictionService> implements OnInit {
  private readonly jurisdictionService = inject(JurisdictionService)
  private readonly taxTypeService = inject(TaxTypeService)
  readonly apiService = this.jurisdictionService

  readonly jurisdictions = this.jurisdictionService.selectAll
  readonly taxTypesById = this.taxTypeService.taxTypesMap

  override ngOnInit() {
    super.ngOnInit()
    this.taxTypeService.fetch()
  }
}
