import {CurrencyPipe, DatePipe} from '@angular/common'
import {Component, computed, effect, inject, viewChild} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {Skeleton} from 'primeng/skeleton'
import {Table, TableModule} from 'primeng/table'
import {TableLazyLoadEvent} from 'primeng/types/table'
import {Tag} from 'primeng/tag'
import {PurchaseStatus} from '../../../../../api/location-level/retail/purchase/purchase-status.enum'
import {PurchaseSearchResult} from '../../../../../api/location-level/retail/purchase/purchase-search-result.model'
import {PurchaseSearchResultService} from '../../../../../api/location-level/retail/purchase/purchase-search-result.service'
import {PurchaseSessionService} from '../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {loadNextOnLazyLoad} from '../../../../../api/util/paginated-api/paginated-lazy-load.util'
import {resetVirtualScrollOnSearch} from '../../../../../utils/primeng-table.util'
import {NullSafePipe} from '../../../../../utils/pipes/null-safe.pipe'
import {PrettifyEnumPipe} from '../../../../../utils/pipes/prettify-enum.pipe'
import {AutoStretchDirective} from '../../../../reusable/auto-stretch.directive'
import {EmptyRowComponent} from '../../../../reusable/empty-row/empty-row.component'
import {PaymentStatusSeverityPipe} from '../../../../../api/cross-tier/payment-status-severity.pipe'
import {PurchaseFlowModeService} from '../purchase-flow-mode.service'
import {PurchaseFormNavigator} from '../purchase-form/form-utils/purchase-form-navigator'
import {PurchaseStatusSeverityPipe} from '../purchase-status-severity.pipe'

@Component({
  selector: 'esr-purchase-grid',
  templateUrl: 'purchase-grid.component.html',
  imports: [
    TableModule,
    ButtonDirective,
    Tag,
    Skeleton,
    NullSafePipe,
    PrettifyEnumPipe,
    PurchaseStatusSeverityPipe,
    DatePipe,
    AutoStretchDirective,
    CurrencyPipe,
    PaymentStatusSeverityPipe,
    EmptyRowComponent
  ]
})
export class PurchaseGridComponent {
  private readonly purchaseSearchResultService = inject(PurchaseSearchResultService)
  private readonly purchaseSessionService = inject(PurchaseSessionService)
  private readonly purchaseFlowModeService = inject(PurchaseFlowModeService)
  private readonly navigator = inject(PurchaseFormNavigator)

  private readonly table = viewChild(Table)

  readonly purchases = this.purchaseSearchResultService.selectAll
  readonly loading = computed(() =>
    this.purchaseSearchResultService.selectLoading() || this.purchaseSessionService.selectLoading()
  )

  readonly $resetScrollOnSearch = effect(() => {
    this.purchaseSearchResultService.freshLoadCompleted()
    const table = this.table()
    if (table) {
      resetVirtualScrollOnSearch(table)
    }
  })

  onLazyLoad(lazyLoadEvent: TableLazyLoadEvent): void {
    loadNextOnLazyLoad(this.purchaseSearchResultService, lazyLoadEvent.last)
  }

  onEditPurchase(purchase: PurchaseSearchResult) {
    if (this.purchaseFlowModeService.isSessionFlow() && purchase.purchaseStatus === PurchaseStatus.DRAFT) {
      this.navigator.openForEditPurchase(purchase.id)
    } else {
      this.navigator.openSavedPurchase(purchase)
    }
  }
}
