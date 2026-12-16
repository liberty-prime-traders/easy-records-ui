import {AsyncPipe} from '@angular/common'
import {Component, computed, effect, inject, OnInit, signal, untracked} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {Dialog} from 'primeng/dialog'
import {Tab, TabList, Tabs} from 'primeng/tabs'
import {Tag} from 'primeng/tag'
import {ExpenseSourceType} from '../../../../api/cross-tier/core/expense/expense-source-type.enum'
import {LocationProductService} from '../../../../api/location-level/retail/location-product/location-product.service'
import {LocationProductPaginatedSearchService} from '../../../../api/location-level/retail/location-product/location-product-paginated-search.service'
import {StockCountStatus} from '../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {
  StockCount,
  StockCountLine,
  StockCountLineUpdateRequest
} from '../../../../api/location-level/retail/stock-count/stock-count.model'
import {StockCountSearchResultService} from '../../../../api/location-level/retail/stock-count/stock-count-search-result.service'
import {StockCountService} from '../../../../api/location-level/retail/stock-count/stock-count.service'
import {ConversionContext} from '../../../../api/organization-level/retail/unit-conversion/conversion-context.model'
import {UnitConversionService} from '../../../../api/organization-level/retail/unit-conversion/unit-conversion.service'
import {ScreenSizeService} from '../../../../utils/services/screen-size.service'
import {ContextualExpenseGridComponent} from '../../../cross-tier/core/expenses/contextual-expense-grid/contextual-expense-grid.component'
import {ErrorSummaryComponent} from '../../../reusable/error-summary/error-summary.component'
import {StockCountFilterComponent} from './stock-count-filter/stock-count-filter.component'
import {StockCountFormComponent} from './stock-count-form/stock-count-form.component'
import {StockCountGridComponent} from './stock-count-grid/stock-count-grid.component'
import {StockCountLineGridComponent} from './stock-count-line-grid/stock-count-line-grid.component'
import {StockCountReviewComponent} from './stock-count-review/stock-count-review.component'
import {StockCountView} from './stock-count-view.enum'

@Component({
  selector: 'esr-stock-count',
  imports: [
    AsyncPipe,
    ErrorSummaryComponent,
    ButtonDirective,
    Dialog,
    Tab,
    TabList,
    Tabs,
    Tag,
    StockCountFilterComponent,
    StockCountFormComponent,
    StockCountGridComponent,
    StockCountLineGridComponent,
    StockCountReviewComponent,
    ContextualExpenseGridComponent
  ],
  templateUrl: './stock-count.component.html',
})
export class StockCountComponent implements OnInit {
  private readonly stockCountService = inject(StockCountService)
  private readonly stockCountSearchResultService = inject(StockCountSearchResultService)
  private readonly locationProductService = inject(LocationProductService)
  private readonly locationProductSearchService = inject(LocationProductPaginatedSearchService)
  private readonly unitConversionService = inject(UnitConversionService)
  private readonly screenSizeService = inject(ScreenSizeService)

  readonly StockCountView = StockCountView
  readonly StockCountStatus = StockCountStatus
  readonly ExpenseSourceType = ExpenseSourceType
  readonly isMobileNavigation$ = this.screenSizeService.isMobileNavigation$
  readonly activeTab = signal('0')
  readonly closeDialogVisible = signal(false)
  readonly view = signal<StockCountView>(StockCountView.LIST)
  readonly activeCount = signal<StockCount | null>(null)
  readonly counts = computed(() => this.stockCountSearchResultService.selectAll().filter(count => !count.placeholder))
  readonly search = signal('')
  readonly statusFilter = signal<'ALL' | StockCountStatus>('ALL')
  readonly countDate = signal(new Date().toISOString().slice(0, 10))
  readonly blind = signal(true)
  readonly failureMessages = computed(() => [
    ...this.stockCountService.selectFailureMessages(),
    ...this.stockCountSearchResultService.selectFailureMessages()
  ])
  readonly productMap = computed(() => {
    const products = this.locationProductSearchService.selectAll().filter(product => !product.placeholder)
    return new Map(products.map(product => [String(product.id), product]))
  })

  private readonly initializeResolvedProducts = effect(() => {
    const count = this.activeCount()
    this.productMap()
    if (count) untracked(() => this.applyBaseUnits(String(count.id)))
  })

  stockCountReference(count: StockCount): string {
    return count.referenceNumber ?? String(count.id)
  }

  readonly filteredCounts = computed(() => {
    const search = this.search().trim().toLowerCase()
    const status = this.statusFilter()
    return this.counts().filter(count => {
      const matchesSearch = !search || count.referenceNumber?.toLowerCase().includes(search)
      const matchesStatus = status === 'ALL' || count.status === status
      return matchesSearch && matchesStatus
    })
  })

  ngOnInit(): void {
    this.refreshCounts()
    this.locationProductSearchService.forceRefetch({})
  }

  startNewCount(): void {
    this.activeCount.set(null)
    this.countDate.set(new Date().toISOString().slice(0, 10))
    this.blind.set(true)
    this.view.set(StockCountView.NEW)
  }

  startCounting(): void {
    const existingDraft = this.activeCount()
    if (existingDraft?.status === StockCountStatus.DRAFT) {
      this.stockCountService.start(String(existingDraft.id), {
        onSuccess: (started) => {
          this.setActiveCount(started, StockCountView.COUNT)
          this.refreshCounts()
        }
      })
      return
    }

    this.stockCountService.post(
      {countDate: this.countDate(), blind: this.blind()},
      {
        onSuccess: (draft) => this.stockCountService.start(String(draft.id), {
          onSuccess: (started) => {
            this.setActiveCount(started, StockCountView.COUNT)
            this.refreshCounts()
          }
        })
      }
    )
  }

  openCount(count: StockCount): void {
    if (count.status === StockCountStatus.DRAFT) {
      this.countDate.set(count.countDate)
      this.blind.set(count.blind)
    }
    const nextView = count.status === StockCountStatus.DRAFT
      ? StockCountView.NEW
      : count.status === StockCountStatus.OPEN
        ? StockCountView.COUNT
        : StockCountView.REVIEW
    this.setActiveCount(count, nextView)
  }

  updateCountedQuantity(count: StockCount, line: StockCountLine, value: number | string | null): void {
    if (!this.canEditLine(line)) return
    const countedQuantity = value === '' || value === null ? null : Number(value)
    if (countedQuantity !== null && Number.isNaN(countedQuantity)) return

    const storageCountedQuantity = countedQuantity === null
      ? null
      : countedQuantity * line.storageUnitsPerUserProvidedUnit!
    const update: StockCountLineUpdateRequest = {
      userProvidedQuantity: countedQuantity,
      unitId: line.unitId,
      storageUnitsPerUserProvidedUnit: line.storageUnitsPerUserProvidedUnit,
      storageCountedQuantity
    }
    this.stockCountService.updateLine(String(count.id), line.id, update, {
      onSuccess: updated => {
        this.setActiveCount(updated, StockCountView.COUNT)
        this.refreshCounts()
      }
    })
  }

  updateLineUnit(count: StockCount, line: StockCountLine, unitId: string): void {
    const baseUnitId = this.productMap().get(String(line.locationProductId))?.baseUnitId
    if (!baseUnitId) return

    const ratio = unitId === baseUnitId
      ? 1
      : this.unitConversionService.resolveFactor({
        sourceUnitId: baseUnitId,
        targetUnitId: unitId,
        value: 0,
        conversionFactor: 1
      } as ConversionContext)
    if (!ratio || ratio < 1 || !Number.isInteger(ratio)) return

    line.unitId = unitId
    line.storageUnitsPerUserProvidedUnit = ratio
    if (line.userProvidedQuantity !== null) {
      this.updateCountedQuantity(count, line, line.userProvidedQuantity)
    }
  }

  canEditLine(line: StockCountLine): boolean {
    return line.unitId !== null
      && line.storageUnitsPerUserProvidedUnit !== null
      && line.storageUnitsPerUserProvidedUnit > 0
  }

  closeForReview(): void {
    const count = this.activeCount()
    if (!count) return
    this.stockCountService.close(String(count.id), {
      onSuccess: updated => {
        this.closeDialogVisible.set(false)
        this.setActiveCount(updated, StockCountView.REVIEW)
        this.refreshCounts()
      }
    })
  }

  onReviewCountUpdated(updated: StockCount): void {
    this.activeCount.set(updated)
    if (updated.status !== StockCountStatus.REVIEW) this.refreshCounts()
  }

  onSentBack(updated: StockCount): void {
    this.setActiveCount(updated, StockCountView.COUNT)
    this.refreshCounts()
  }

  backToList(): void {
    this.activeCount.set(null)
    this.view.set(StockCountView.LIST)
    this.refreshCounts()
  }

  onTabChange(value: string | number | undefined): void {
    if (typeof value === 'string') this.activeTab.set(value)
  }

  countedProducts(count = this.activeCount()): number {
    return count?.lines.filter(line => line.storageCountedQuantity !== null).length ?? 0
  }

  uncountedLines(count: StockCount): StockCountLine[] {
    return count.lines.filter(line => line.storageCountedQuantity === null)
  }

  uncountedZeroStockLines(count: StockCount): number {
    return this.uncountedLines(count)
      .filter(line => line.expectedStorageQuantity !== null && line.expectedStorageQuantity <= 0).length
  }

  uncountedHasStockLines(count: StockCount): number {
    return this.uncountedLines(count)
      .filter(line => line.expectedStorageQuantity !== null && line.expectedStorageQuantity > 0).length
  }

  private setActiveCount(count: StockCount, view: StockCountView): void {
    this.activeCount.set(count)
    this.view.set(view)
    this.activeTab.set('0')
    this.resolveProducts(count)
  }

  private resolveProducts(count: StockCount): void {
    this.applyBaseUnits(String(count.id))
    const missingProductIds = [...new Set(count.lines
      .filter(line => !this.productMap().has(String(line.locationProductId)))
      .map(line => String(line.locationProductId)))]
    this.resolveNextProduct(String(count.id), missingProductIds)
  }

  private applyBaseUnits(countId: string): void {
    this.activeCount.update(current => {
      if (!current || String(current.id) !== String(countId)) return current
      const lines = current.lines.map(line => {
        const product = this.productMap().get(String(line.locationProductId))
        return product && line.unitId === null
          ? {...line, unitId: product.baseUnitId, storageUnitsPerUserProvidedUnit: 1}
          : line
      })
      const hasChanges = lines.some((line, index) => line !== current.lines[index])
      return hasChanges ? {
        ...current,
        lines
      } : current
    })
  }

  private resolveNextProduct(countId: string, productIds: string[]): void {
    const productId = productIds.shift()
    if (!productId) return
    this.locationProductService.refetchRequest({
      id: productId,
      callbacks: {
        onSuccess: product => {
          this.activeCount.update(current => {
            if (!current || String(current.id) !== String(countId)) return current
            return {
              ...current,
              lines: current.lines.map(line => line.locationProductId === product.id && line.unitId === null
                ? {...line, unitId: product.baseUnitId, storageUnitsPerUserProvidedUnit: 1}
                : line)
            }
          })
          this.applyBaseUnits(countId)
          this.resolveNextProduct(countId, productIds)
        },
        onFail: () => this.resolveNextProduct(countId, productIds)
      }
    })
  }

  private refreshCounts(): void {
    this.stockCountSearchResultService.forceRefetch({})
  }
}
