import {Component, computed, effect, inject, output, viewChild} from '@angular/core'
import {MessageService} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {Skeleton} from 'primeng/skeleton'
import {Table, TableModule} from 'primeng/table'
import {TableLazyLoadEvent} from 'primeng/types/table'
import {LocationProduct} from '../../../../api/location-level/retail/location-product/location-product.model'
import {ProductSearchParameters} from '../../../../api/cross-tier/retail/product/product-search-parameters.model'
import {UnitConversionGraphService} from '../../../../api/organization-level/retail/unit-conversion/unit-conversion-graph.service'
import {PaginatedBaseService} from '../../../../api/util/paginated-api/paginated-base.service'
import {loadNextOnLazyLoad} from '../../../../api/util/paginated-api/paginated-lazy-load.util'
import {resetVirtualScrollOnSearch} from '../../../../utils/primeng-table.util'
import {NullSafePipe} from '../../../../utils/pipes/null-safe.pipe'
import {ProductFilterService} from '../../../cross-tier/retail/product/product-filter.service'
import {EmptyRowComponent} from '../../../reusable/empty-row/empty-row.component'
import {AutoStretchDirective} from '../../../reusable/auto-stretch.directive'
import {LoadingContainerComponent} from '../../../reusable/loading-container/loading-container.component'
import {OpeningStockCellComponent} from './opening-stock-cell.component'
import {OpeningStockRevisionFormComponent} from './opening-stock-revision/opening-stock-revision-form.component'
import {OpeningStockDeclarationService} from './opening-stock-declaration.service'

@Component({
  selector: 'esr-opening-stock-grid',
  templateUrl: 'opening-stock-grid.component.html',
  imports: [
    TableModule,
    NullSafePipe,
    Skeleton,
    ButtonDirective,
    EmptyRowComponent,
    AutoStretchDirective,
    LoadingContainerComponent,
    OpeningStockCellComponent,
    OpeningStockRevisionFormComponent
  ]
})
export class OpeningStockGridComponent {
  private readonly productSearchService = inject(PaginatedBaseService<LocationProduct, ProductSearchParameters>)
  private readonly declarationService = inject(OpeningStockDeclarationService)
  private readonly messageService = inject(MessageService)
  private readonly unitConversionGraphService = inject(UnitConversionGraphService)
  readonly productFilterService = inject(ProductFilterService<LocationProduct>)

  readonly canDeclare = this.declarationService.canDeclare
  readonly exitEditMode = output<void>()
  protected readonly unitsReady = computed(() => !this.unitConversionGraphService.isLoading())
  private readonly table = viewChild(Table)

  readonly products = computed(() =>
    [...this.productFilterService.filteredProducts()]
      .sort((a, b) => {
        const rankDifference = this.sortRank(a) - this.sortRank(b)
        if (rankDifference !== 0) return rankDifference
        if (a.productName === b.productName) return 0
        return a.productName > b.productName ? 1 : -1
      })
  )

  private sortRank(product: LocationProduct): number {
    if (product.placeholder) return 2
    return product.openingStockBreakdown ? 1 : 0
  }

  protected readonly loading = computed(() =>
    this.productSearchService.selectLoading()
    || this.declarationService.saving()
    || this.unitConversionGraphService.isLoading()
  )

  readonly $resetScrollOnSearch = effect(() => {
    this.productFilterService.searchTriggered()
    this.productSearchService.freshLoadCompleted()
    const table = this.table()
    if (table) {
      resetVirtualScrollOnSearch(table)
    }
  })

  onLazyLoad(lazyLoadEvent: TableLazyLoadEvent): void {
    loadNextOnLazyLoad(this.productSearchService, lazyLoadEvent.last)
  }

  collapseRows() {
    const table = this.table()
    if (table) table.expandedRowKeys = {}
  }

  declareAll() {
    this.declarationService.declareAll(this.messageService)
  }
}
