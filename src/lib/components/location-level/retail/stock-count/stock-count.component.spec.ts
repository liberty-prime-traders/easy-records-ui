import {signal} from '@angular/core'
import {Router, provideRouter} from '@angular/router'
import {BehaviorSubject} from 'rxjs'
import {ComponentFixture, TestBed} from '@angular/core/testing'
import {LocationProductPaginatedSearchService} from '../../../../api/location-level/retail/location-product/location-product-paginated-search.service'
import {LocationProductService} from '../../../../api/location-level/retail/location-product/location-product.service'
import {StockCountStatus} from '../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {StockCountType} from '../../../../api/location-level/retail/stock-count/stock-count-type.enum'
import {StockCount, StockCountLine} from '../../../../api/location-level/retail/stock-count/stock-count.model'
import {StockCountSearchResultService} from '../../../../api/location-level/retail/stock-count/stock-count-search-result.service'
import {StockCountService} from '../../../../api/location-level/retail/stock-count/stock-count.service'
import {StockMovementReasonService} from '../../../../api/organization-level/retail/stock-movement-reason/stock-movement-reason.service'
import {UnitConversionService} from '../../../../api/organization-level/retail/unit-conversion/unit-conversion.service'
import {UnitConversionGraphService} from '../../../../api/organization-level/retail/unit-conversion/unit-conversion-graph.service'
import {ContextualExpenseService} from '../../../../api/cross-tier/core/contextual-expense/contextual-expense.service'
import {ScreenSizeService} from '../../../../utils/services/screen-size.service'
import {addDays, getTodayStr} from '../../../../utils/dates'
import {StockCountView} from './stock-count-view.enum'
import {StockCountComponent} from './stock-count.component'

describe('StockCountComponent', () => {
  let fixture: ComponentFixture<StockCountComponent>
  let component: StockCountComponent

  const stockCountService = {
    post: jest.fn(),
    start: jest.fn(),
    updateDraft: jest.fn(),
    updateLine: jest.fn(),
    close: jest.fn(),
    refetchRequest: jest.fn(),
    selectFailureMessages: jest.fn(() => [] as string[])
  }
  const countsSignal = signal<StockCount[]>([])
  const searchResultService = {
    selectAll: jest.fn(() => countsSignal()),
    forceRefetch: jest.fn(),
    selectFailureMessages: jest.fn(() => [] as string[])
  }
  const locationProductService = {refetchRequest: jest.fn()}
  const locationProductSearchService = {
    forceRefetch: jest.fn(),
    selectAll: jest.fn(() => [])
  }
  const unitConversionService = {resolveFactor: jest.fn()}
  const contextualExpenseService = {
    selectForGroup: jest.fn(() => signal([])),
    fetchForSource: jest.fn()
  }
  const unitConversionGraphService = {
    getUnitLabel: jest.fn((unitId: string) => unitId),
    getTargets: jest.fn(() => new Map())
  }
  const stockMovementReasonService = {
    fetch: jest.fn(),
    selectAll: jest.fn(() => [])
  }
  const mobileNavigation$ = new BehaviorSubject(false)
  let router: Router

  const line = (overrides: Partial<StockCountLine> = {}): StockCountLine => ({
    id: 'line-1',
    locationProductId: 'product-1',
    expectedStorageQuantity: 4,
    userProvidedQuantity: null,
    unitId: 'each',
    storageUnitsPerUserProvidedUnit: 1,
    storageCountedQuantity: null,
    reasons: [],
    decision: null,
    ...overrides
  })

  const count = (overrides: Partial<StockCount> = {}): StockCount => ({
    id: 'count-1',
    referenceNumber: 'SC-0001',
    status: StockCountStatus.OPEN,
    countDate: '2026-12-15',
    blind: true,
    countType: StockCountType.FULL,
    startedOn: null,
    startedBy: null,
    reviewedOn: null,
    closedOn: null,
    lineCount: 2,
    countedLineCount: 1,
    uncountedZeroStockLineCount: 0,
    uncountedHasStockLineCount: 1,
    varianceStorageQuantity: null,
    varianceLineCount: null,
    lines: [line(), line({id: 'line-2', locationProductId: 'product-2', expectedStorageQuantity: 2, storageCountedQuantity: 2})],
    ...overrides
  } as StockCount)

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? ''
  const button = (label: string) =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'))
      .find(element => element.textContent?.includes(label)) ?? null

  beforeEach(() => {
    jest.clearAllMocks()
    mobileNavigation$.next(false)
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {provide: StockCountService, useValue: stockCountService},
        {provide: StockCountSearchResultService, useValue: searchResultService},
        {provide: LocationProductService, useValue: locationProductService},
        {provide: LocationProductPaginatedSearchService, useValue: locationProductSearchService},
        {provide: UnitConversionService, useValue: unitConversionService},
        {provide: ContextualExpenseService, useValue: contextualExpenseService},
        {provide: UnitConversionGraphService, useValue: unitConversionGraphService},
        {provide: StockMovementReasonService, useValue: stockMovementReasonService},
        {provide: ScreenSizeService, useValue: {isTabletOrSmaller$: mobileNavigation$}}
      ]
    })
    router = TestBed.inject(Router)
    jest.spyOn(router, 'navigateByUrl').mockResolvedValue(true)
    fixture = TestBed.createComponent(StockCountComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('renders the list header, filters and count rows on load', () => {
    countsSignal.set([count(), count({id: 'count-2', referenceNumber: 'SC-0002', status: StockCountStatus.DRAFT})])
    fixture.detectChanges()

    expect(text()).toContain('Stock counts')
    expect(text()).toContain('New count')
    expect(text()).toContain('SC-0001')
    expect(text()).toContain('SC-0002')
    expect((fixture.nativeElement as HTMLElement).querySelector('esr-stock-count-filter')).not.toBeNull()
    expect((fixture.nativeElement as HTMLElement).querySelector('esr-stock-count-grid')).not.toBeNull()
    expect(locationProductSearchService.forceRefetch).toHaveBeenCalledWith({})
  })

  it('defaults the list to the previous seven days', () => {
    expect(component.fromDate()).toBe(addDays(getTodayStr(), -7))
    expect(component.toDate()).toBe(getTodayStr())
    expect(searchResultService.forceRefetch).toHaveBeenCalledWith({
      fromDate: addDays(getTodayStr(), -7),
      toDate: getTodayStr(),
      statuses: []
    })
  })

  it('filters the list by search text and status', () => {
    countsSignal.set([
      count(),
      count({id: 'count-2', referenceNumber: 'SC-0002', status: StockCountStatus.DRAFT})
    ])
    component.search.set('sc-0002')
    expect(component.filteredCounts().map(item => item.referenceNumber)).toEqual(['SC-0002'])

    component.search.set('')
    component.statusFilter.set([StockCountStatus.DRAFT])
    expect(component.filteredCounts().map(item => item.referenceNumber)).toEqual(['SC-0002'])

    component.statusFilter.set([])
    expect(component.filteredCounts()).toHaveLength(2)
  })

  it('sends date and status filters to the backend search endpoint', () => {
    component.updateFromDate('2026-12-10')
    component.updateToDate('2026-12-20')
    component.updateStatuses([StockCountStatus.REVIEW, StockCountStatus.OPEN])

    expect(searchResultService.forceRefetch).toHaveBeenLastCalledWith({
      fromDate: '2026-12-10',
      toDate: '2026-12-20',
      statuses: [StockCountStatus.REVIEW, StockCountStatus.OPEN]
    })
  })

  it('does not query an invalid date range', () => {
    searchResultService.forceRefetch.mockClear()

    component.updateFromDate('2026-12-20')
    searchResultService.forceRefetch.mockClear()
    component.updateToDate('2026-12-10')

    expect(searchResultService.forceRefetch).not.toHaveBeenCalled()
  })

  it('builds a direct detail route when a count is opened', () => {
    component.openCount(count({status: StockCountStatus.REVIEW}))

    expect(router.navigateByUrl).toHaveBeenCalledWith('/secure/location-dashboard/stock-counts/count-1/review')
  })

  it('counts only lines with a persisted storage quantity', () => {
    const openCount = count({
      lines: [
        line({storageCountedQuantity: 6}),
        line({id: 'line-2', storageCountedQuantity: null, expectedStorageQuantity: 0}),
        line({id: 'line-3', storageCountedQuantity: 0}),
        line({id: 'line-4', storageCountedQuantity: null, expectedStorageQuantity: 5}),
        line({id: 'line-5', storageCountedQuantity: null, expectedStorageQuantity: null})
      ]
    })

    expect(component.countedProducts(openCount)).toBe(2)
  })

  it('shows both uncounted split cards in the close dialog of a blind count', () => {
    component.openCount(count({
      status: StockCountStatus.OPEN,
      blind: true,
      lines: [
        line({storageCountedQuantity: 6}),
        line({id: 'line-2', storageCountedQuantity: null, expectedStorageQuantity: 0}),
        line({id: 'line-3', storageCountedQuantity: null, expectedStorageQuantity: 5})
      ],
      lineCount: 3,
      uncountedZeroStockLineCount: 1,
      uncountedHasStockLineCount: 1
    }))
    fixture.detectChanges()

    button('Close count')!.click()
    fixture.detectChanges()

    expect(component.closeDialogVisible()).toBe(true)
    expect(document.body.textContent).toContain('Uncounted, zero stock')
    expect(document.body.textContent).toContain('1 line')
    expect(document.body.textContent).not.toContain('1 lines')
    expect(document.body.textContent).toContain('Uncounted, has stock')
    expect(document.body.textContent).toContain('1 of 3')
  })

  it('opens a draft count in the setup view and resumes it instead of creating a new one', () => {
    const draft = count({status: StockCountStatus.DRAFT, blind: false, countDate: '2026-12-01'})

    component.openCount(draft)

    expect(component.view()).toBe(StockCountView.NEW)
    expect(component.blind()).toBe(false)
    expect(component.countDate()).toBe('2026-12-01')

    stockCountService.updateDraft.mockImplementation((
      _id: string,
      _request: unknown,
      callbacks: {onSuccess: (saved: StockCount) => void}
    ) => callbacks.onSuccess(draft))
    component.startCounting()

    expect(stockCountService.post).not.toHaveBeenCalled()
    expect(stockCountService.updateDraft).toHaveBeenCalledWith('count-1', {
      countDate: '2026-12-01',
      blind: false
    }, expect.anything())
    expect(stockCountService.start).toHaveBeenCalledWith('count-1', expect.anything())
  })

  it('creates then starts a fresh count from the new-count view', () => {
    component.startNewCount()
    component.startCounting()

    expect(stockCountService.post).toHaveBeenCalledWith(
      expect.objectContaining({countDate: expect.any(String), blind: true}),
      expect.anything()
    )
  })

  it('opens an open count on the count sheet and a reviewed count on the review view', () => {
    component.openCount(count({status: StockCountStatus.OPEN}))
    expect(component.view()).toBe(StockCountView.COUNT)

    component.openCount(count({status: StockCountStatus.REVIEW}))
    expect(component.view()).toBe(StockCountView.REVIEW)
  })

  it('persists a counted quantity converted to storage units on blur', () => {
    component.openCount(count())
    const countedLine = line({unitId: 'case', storageUnitsPerUserProvidedUnit: 6, storageCountedQuantity: null})

    component.updateCountedQuantity(component.activeCount()!, countedLine, 3)

    expect(stockCountService.updateLine).toHaveBeenCalledWith(
      'count-1',
      'line-1',
      {
        userProvidedQuantity: 3,
        unitId: 'case',
        storageUnitsPerUserProvidedUnit: 6,
        storageCountedQuantity: 18
      },
      expect.anything()
    )
  })

  it('clears a counted quantity by sending all counted fields as null', () => {
    component.openCount(count())
    const countedLine = line({unitId: 'case', storageUnitsPerUserProvidedUnit: 6, storageCountedQuantity: 18})

    component.updateCountedQuantity(component.activeCount()!, countedLine, '')

    expect(stockCountService.updateLine).toHaveBeenCalledWith(
      'count-1',
      'line-1',
      {
        userProvidedQuantity: null,
        unitId: null,
        storageUnitsPerUserProvidedUnit: null,
        storageCountedQuantity: null
      },
      expect.anything()
    )
  })

  it('ignores quantity updates on lines without a valid unit conversion and malformed input', () => {
    component.openCount(count())
    const uneditable = line({unitId: null, storageUnitsPerUserProvidedUnit: null})

    component.updateCountedQuantity(component.activeCount()!, uneditable, 5)
    component.updateCountedQuantity(component.activeCount()!, line(), 'abc')

    expect(stockCountService.updateLine).not.toHaveBeenCalled()
  })

  it('allows closing a partially counted sheet and confirms through the close dialog', () => {
    component.openCount(count({
      status: StockCountStatus.OPEN,
      blind: false,
      lines: [
        line({expectedStorageQuantity: 0}),
        line({id: 'line-2', expectedStorageQuantity: 3}),
        line({id: 'line-3', storageCountedQuantity: 2})
      ],
      lineCount: 3
    }))
    fixture.detectChanges()

    expect(text()).toContain('SC-0001')
    const close = button('Close count')
    expect(close!.disabled).toBe(false)

    close!.click()
    fixture.detectChanges()

    expect(component.closeDialogVisible()).toBe(true)
    expect(document.body.textContent).toContain('Close count SC-0001?')
    expect(document.body.textContent).toContain('Closing sends this count to review. Stock only changes after someone approves it.')
    expect(document.body.textContent).toContain('1 of 3')
    expect(document.body.textContent).toContain('Uncounted, zero stock')
    expect(document.body.textContent).toContain('0 lines')
    expect(document.body.textContent).toContain('Uncounted, has stock')
    expect(document.body.textContent).toContain('1 line')
    expect(document.body.textContent).not.toContain('1 lines')
  })

  it('disables closing a count that has no lines', () => {
    component.openCount(count({status: StockCountStatus.OPEN, lines: [], lineCount: 0}))
    fixture.detectChanges()

    expect(button('Close count')!.disabled).toBe(true)
  })

  it('renders the review workspace on desktop and tablet-sized screens', () => {
    component.openCount(count({status: StockCountStatus.REVIEW, blind: false}))
    fixture.detectChanges()

    expect(text()).toContain('Review · SC-0001')
    expect((fixture.nativeElement as HTMLElement).querySelector('esr-stock-count-review')).not.toBeNull()
    expect(stockMovementReasonService.fetch).toHaveBeenCalled()

    mobileNavigation$.next(true)
    fixture.detectChanges()

    expect((fixture.nativeElement as HTMLElement).querySelector('esr-stock-count-review')).not.toBeNull()
  })

  it('closes for review and hides the dialog once the count moves to review', () => {
    stockCountService.close.mockImplementation((_id: string, callbacks: {onSuccess: (updated: StockCount) => void}) =>
      callbacks.onSuccess(count({status: StockCountStatus.REVIEW})))
    component.openCount(count({status: StockCountStatus.OPEN}))
    component.closeDialogVisible.set(true)

    component.closeForReview()

    expect(stockCountService.close).toHaveBeenCalledWith('count-1', expect.anything())
    expect(component.closeDialogVisible()).toBe(false)
    expect(component.view()).toBe(StockCountView.REVIEW)
    expect(searchResultService.forceRefetch).toHaveBeenCalledWith({
      fromDate: addDays(getTodayStr(), -7),
      toDate: getTodayStr(),
      statuses: []
    })
  })

  it('returns to the count sheet when the review is sent back', () => {
    component.openCount(count({status: StockCountStatus.REVIEW}))

    component.onSentBack(count({status: StockCountStatus.OPEN}))

    expect(component.view()).toBe(StockCountView.COUNT)
    expect(component.activeCount()!.status).toBe(StockCountStatus.OPEN)
  })

  it('keeps the review view on review updates and refreshes the list once the count leaves review', () => {
    component.openCount(count({status: StockCountStatus.REVIEW}))
    searchResultService.forceRefetch.mockClear()

    component.onReviewCountUpdated(count({status: StockCountStatus.REVIEW, countedLineCount: 2}))
    expect(component.view()).toBe(StockCountView.REVIEW)
    expect(searchResultService.forceRefetch).not.toHaveBeenCalled()

    component.onReviewCountUpdated(count({status: StockCountStatus.CLOSING}))
    expect(component.activeCount()!.status).toBe(StockCountStatus.CLOSING)
    expect(searchResultService.forceRefetch).toHaveBeenCalledWith({
      fromDate: addDays(getTodayStr(), -7),
      toDate: getTodayStr(),
      statuses: []
    })
  })

  it('uses the reference number as the expense source reference', () => {
    expect(component.stockCountReference(count())).toBe('SC-0001')
    expect(component.stockCountReference(count({referenceNumber: undefined}))).toBe('count-1')
  })
})
