import {AsyncPipe, NgTemplateOutlet} from '@angular/common'
import {Component, computed, effect, inject, OnInit, signal, untracked} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {ActivatedRoute, Router} from '@angular/router'
import {MenuItem} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {Dialog} from 'primeng/dialog'
import {IconField} from 'primeng/iconfield'
import {InputIcon} from 'primeng/inputicon'
import {InputText} from 'primeng/inputtext'
import {Tab, TabList, Tabs} from 'primeng/tabs'
import {Tag} from 'primeng/tag'
import {ToggleSwitch} from 'primeng/toggleswitch'
import {ProgressBar} from 'primeng/progressbar'
import {SelectButton} from 'primeng/selectbutton'
import {addDays, getTodayStr} from '../../../../utils/dates'
import {PluralPipe} from '../../../../utils/pipes/plural.pipe'
import {PrettifyEnumPipe} from '../../../../utils/pipes/prettify-enum.pipe'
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
import {StockCountSearchParameters} from '../../../../api/location-level/retail/stock-count/stock-count-search-parameters.model'
import {StockCountService} from '../../../../api/location-level/retail/stock-count/stock-count.service'
import {ConversionContext} from '../../../../api/organization-level/retail/unit-conversion/conversion-context.model'
import {UnitConversionService} from '../../../../api/organization-level/retail/unit-conversion/unit-conversion.service'
import {ScreenSizeService} from '../../../../utils/services/screen-size.service'
import {BreadcrumbComponent} from '../../../reusable/breadcrumb/breadcrumb.component'
import {ContextualExpenseGridComponent} from '../../../cross-tier/core/expenses/contextual-expense-grid/contextual-expense-grid.component'
import {ErrorSummaryComponent} from '../../../reusable/error-summary/error-summary.component'
import {StockCountFilterComponent} from './stock-count-filter/stock-count-filter.component'
import {StockCountFormComponent} from './stock-count-form/stock-count-form.component'
import {StockCountGridComponent} from './stock-count-grid/stock-count-grid.component'
import {StockCountLineGridComponent} from './stock-count-line-grid/stock-count-line-grid.component'
import {StockCountReviewComponent} from './stock-count-review/stock-count-review.component'
import {StockCountView} from './stock-count-view.enum'
import {StockCountStatusSeverityPipe} from './stock-count-status-severity.pipe'
import {StockCountLineFilter} from './stock-count-line-filter.enum'
import {SelectItem} from '../../../../utils/types/select-item.type'

@Component({
  selector: 'esr-stock-count',
  imports: [
    AsyncPipe,
    NgTemplateOutlet,
    ErrorSummaryComponent,
    BreadcrumbComponent,
    ButtonDirective,
    Dialog,
    IconField,
    InputIcon,
    InputText,
    Tab,
    TabList,
    Tabs,
    Tag,
    ToggleSwitch,
    ProgressBar,
    SelectButton,
    PrettifyEnumPipe,
    PluralPipe,
    StockCountStatusSeverityPipe,
    FormsModule,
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
  private readonly activatedRoute = inject(ActivatedRoute)
  private readonly router = inject(Router)

  readonly StockCountView = StockCountView
  readonly StockCountStatus = StockCountStatus
  readonly ExpenseSourceType = ExpenseSourceType
  readonly isTabletOrSmaller$ = this.screenSizeService.isTabletOrSmaller$
  readonly activeTab = signal('0')
  readonly mobileActionsVisible = signal(false)
  readonly closeDialogVisible = signal(false)
  readonly view = signal<StockCountView>(StockCountView.LIST)
  readonly activeCount = signal<StockCount | null>(null)
  readonly counts = computed(() => this.stockCountSearchResultService.selectAll().filter(count => !count.placeholder))
  readonly search = signal('')
  readonly statusFilter = signal<StockCountStatus[]>([])
  readonly fromDate = signal<string | null>(addDays(getTodayStr(), -7))
  readonly toDate = signal<string | null>(getTodayStr())
  readonly countDate = signal(new Date().toISOString().slice(0, 10))
  readonly blind = signal(true)
  readonly lineSearch = signal('')
  readonly lineFilter = signal(StockCountLineFilter.ALL)
  readonly lineFilterOptions: SelectItem<StockCountLineFilter>[] = [
    {label: 'All', value: StockCountLineFilter.ALL},
    {label: 'Uncounted', value: StockCountLineFilter.UNCOUNTED},
    {label: 'Counted', value: StockCountLineFilter.COUNTED}
  ]
  readonly failureMessages = computed(() => [
    ...this.stockCountService.selectFailureMessages(),
    ...this.stockCountSearchResultService.selectFailureMessages()
  ])
  readonly listBreadcrumbItems: MenuItem[] = [{label: 'Stock Counts'}]
  readonly breadcrumbs = computed<MenuItem[]>(() => {
    const items: MenuItem[] = [{label: 'Stock Counts', routerLink: this.stockCountsPath()}]
    const count = this.activeCount()
    if (this.view() === StockCountView.NEW) {
      items.push({label: count?.referenceNumber ?? (count ? 'Draft count' : 'New')})
    } else if (count && this.view() === StockCountView.COUNT) {
      items.push({label: count.referenceNumber})
    } else if (count && this.view() === StockCountView.REVIEW) {
      items.push({label: count.referenceNumber})
      items.push({label: 'Review'})
    }
    return items
  })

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
    const statuses = this.statusFilter()
    return this.counts().filter(count => {
      const matchesSearch = !search || count.referenceNumber?.toLowerCase().includes(search)
      const matchesStatus = statuses.length === 0 || statuses.includes(count.status)
      return matchesSearch && matchesStatus
    })
  })

  ngOnInit(): void {
    this.initializeRouteView()
    this.refreshCounts()
    this.locationProductSearchService.forceRefetch({})
  }

  startNewCount(): void {
    this.activeCount.set(null)
    this.countDate.set(new Date().toISOString().slice(0, 10))
    this.blind.set(true)
    this.view.set(StockCountView.NEW)
    this.navigateStockCountRoute('new')
  }

  startCounting(): void {
    const existingDraft = this.activeCount()
    if (existingDraft?.status === StockCountStatus.DRAFT) {
      this.stockCountService.updateDraft(String(existingDraft.id), {
        countDate: this.countDate(),
        blind: this.blind()
      }, {
        onSuccess: saved => this.stockCountService.start(String(saved.id), {
          onSuccess: started => {
            this.setActiveCount(started, StockCountView.COUNT)
            this.refreshCounts()
            this.navigateToCountView(started, StockCountView.COUNT)
          }
        })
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
            this.navigateToCountView(started, StockCountView.COUNT)
          }
        })
      }
    )
  }

  saveDraft(): void {
    const draft = this.activeCount()
    const request = {countDate: this.countDate(), blind: this.blind()}
    const callbacks = {
      onSuccess: (saved: StockCount) => {
        this.setActiveCount(saved, StockCountView.NEW)
        this.refreshCounts()
        this.navigateToEditView(saved)
      }
    }
    if (draft?.status === StockCountStatus.DRAFT) {
      this.stockCountService.updateDraft(String(draft.id), request, callbacks)
    } else {
      this.stockCountService.post(request, callbacks)
    }
  }

  updateExpectedVisibility(count: StockCount, showExpected: boolean): void {
    this.stockCountService.updateBlind(String(count.id), !showExpected, {
      onSuccess: updated => this.setActiveCount(updated, StockCountView.COUNT)
    })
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
    if (nextView === StockCountView.NEW) this.navigateToEditView(count)
    else this.navigateToCountView(count, nextView)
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
      unitId: countedQuantity === null ? null : line.unitId,
      storageUnitsPerUserProvidedUnit: countedQuantity === null ? null : line.storageUnitsPerUserProvidedUnit,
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
        this.navigateToCountView(updated, StockCountView.REVIEW)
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
    this.navigateToCountView(updated, StockCountView.COUNT)
  }

  backToList(): void {
    this.activeCount.set(null)
    this.view.set(StockCountView.LIST)
    this.refreshCounts()
    this.navigateStockCountRoute()
  }

  onTabChange(value: string | number | undefined): void {
    if (typeof value === 'string') {
      this.activeTab.set(value)
      this.mobileActionsVisible.set(false)
    }
  }

  updateStatuses(statuses: StockCountStatus[]): void {
    this.statusFilter.set(statuses)
    this.refreshCounts()
  }

  updateFromDate(value: string | null): void {
    this.fromDate.set(value)
    this.refreshCounts()
  }

  updateToDate(value: string | null): void {
    this.toDate.set(value)
    this.refreshCounts()
  }

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value)
  }

  countedProducts(count = this.activeCount()): number {
    return count?.lines.filter(line => line.storageCountedQuantity !== null).length ?? 0
  }

  countProgress(count: StockCount): number {
    return count.lineCount === 0 ? 0 : Math.round(this.countedProducts(count) / count.lineCount * 100)
  }

  pendingChanges(count: StockCount): number {
    return count.varianceLineCount ?? 0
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
    const fromDate = this.fromDate()
    const toDate = this.toDate()
    if (fromDate && toDate && fromDate > toDate) return

    const parameters: StockCountSearchParameters = {
      fromDate: fromDate ?? undefined,
      toDate: toDate ?? undefined,
      statuses: this.statusFilter()
    }
    this.stockCountSearchResultService.forceRefetch(parameters)
  }

  private initializeRouteView(): void {
    const routePath = this.activatedRoute.snapshot.routeConfig?.path ?? 'stock-counts'
    const countId = this.activatedRoute.snapshot.paramMap.get('stockCountId')
    if (routePath === 'stock-counts') {
      this.view.set(StockCountView.LIST)
      return
    }
    if (routePath === 'stock-counts/new') {
      this.view.set(StockCountView.NEW)
      return
    }
    if (!countId) return

    const requestedView = routePath.endsWith('/edit')
      ? StockCountView.NEW
      : routePath.endsWith('/count')
        ? StockCountView.COUNT
        : StockCountView.REVIEW
    this.view.set(requestedView)
    this.stockCountService.refetchRequest({
      id: countId,
      callbacks: {
        onSuccess: count => {
          const actualView = count.status === StockCountStatus.DRAFT
            ? StockCountView.NEW
            : count.status === StockCountStatus.OPEN
              ? StockCountView.COUNT
              : StockCountView.REVIEW
          this.setActiveCount(count, actualView)
          if (actualView !== requestedView) this.navigateToCountView(count, actualView)
        }
      }
    })
  }

  private stockCountsPath(): string {
    const path = this.router.url.split(/[?#]/)[0]
    const stockCountsIndex = path.indexOf('/stock-counts')
    return stockCountsIndex < 0 ? '/secure/location-dashboard/stock-counts' : path.slice(0, stockCountsIndex + '/stock-counts'.length)
  }

  private navigateStockCountRoute(...segments: string[]): void {
    const suffix = segments.length ? `/${segments.join('/')}` : ''
    this.router.navigateByUrl(`${this.stockCountsPath()}${suffix}`)
  }

  private navigateToEditView(count: StockCount): void {
    this.navigateStockCountRoute(String(count.id), 'edit')
  }

  private navigateToCountView(count: StockCount, view: StockCountView): void {
    const routeView = view === StockCountView.COUNT ? 'count' : 'review'
    this.navigateStockCountRoute(String(count.id), routeView)
  }
}
