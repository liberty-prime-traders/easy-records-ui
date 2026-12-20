import {signal} from '@angular/core'
import {ComponentFixture, TestBed} from '@angular/core/testing'
import {LocationProduct} from '../../../../../api/location-level/retail/location-product/location-product.model'
import {StockCountStatus} from '../../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {StockCountType} from '../../../../../api/location-level/retail/stock-count/stock-count-type.enum'
import {StockCountUncountedDecision} from '../../../../../api/location-level/retail/stock-count/stock-count-uncounted-decision.enum'
import {StockCount, StockCountLine} from '../../../../../api/location-level/retail/stock-count/stock-count.model'
import {StockCountService} from '../../../../../api/location-level/retail/stock-count/stock-count.service'
import {MovementType} from '../../../../../api/organization-level/retail/stock-movement-reason/movement-type.enum'
import {StockMovementReason} from '../../../../../api/organization-level/retail/stock-movement-reason/stock-movement-reason.model'
import {StockMovementReasonService} from '../../../../../api/organization-level/retail/stock-movement-reason/stock-movement-reason.service'
import {UnitConversionGraphService} from '../../../../../api/organization-level/retail/unit-conversion/unit-conversion-graph.service'
import {ScreenSizeService} from '../../../../../utils/services/screen-size.service'
import {StockCountReviewTab} from './stock-count-review-tab.enum'
import {StockCountReviewComponent} from './stock-count-review.component'
import {of} from 'rxjs'

type Callbacks = {onSuccess: (updated: StockCount) => void, onFail?: () => void}

describe('StockCountReviewComponent', () => {
  let fixture: ComponentFixture<StockCountReviewComponent>
  let component: StockCountReviewComponent

  const reasons = signal<StockMovementReason[]>([
    {id: 'damaged', name: 'Damaged', movementTypes: [MovementType.STOCK_ADJUSTMENT_DECREASE], systemDefined: true} as StockMovementReason,
    {id: 'theft', name: 'Theft', movementTypes: [MovementType.STOCK_ADJUSTMENT_DECREASE], systemDefined: true} as StockMovementReason,
    {id: 'found', name: 'Found', movementTypes: [MovementType.STOCK_ADJUSTMENT_INCREASE], systemDefined: true} as StockMovementReason
  ])
  const stockCountService = {
    sendBack: jest.fn(),
    approve: jest.fn(),
    decideLine: jest.fn(),
    addReasonSplit: jest.fn(),
    saveSurplusCost: jest.fn()
  }
  const stockMovementReasonService = {
    fetch: jest.fn(),
    selectAll: jest.fn(() => reasons())
  }
  const unitConversionGraphService = {
    getUnitLabel: jest.fn(() => 'Each'),
    getTargets: jest.fn(() => new Map())
  }

  const line = (overrides: Partial<StockCountLine> = {}): StockCountLine => ({
    id: 'line-1',
    locationProductId: 'product-1',
    expectedStorageQuantity: 5,
    userProvidedQuantity: 3,
    unitId: 'each',
    storageUnitsPerUserProvidedUnit: 1,
    storageCountedQuantity: 3,
    reasons: [],
    decision: null,
    ...overrides
  })

  const count = (overrides: Partial<StockCount> = {}): StockCount => ({
    id: 'count-1',
    referenceNumber: 'SC-0001',
    status: StockCountStatus.REVIEW,
    countDate: '2026-12-15',
    blind: false,
    countType: null,
    startedOn: null,
    reviewedOn: null,
    closedOn: null,
    lineCount: 5,
    countedLineCount: 3,
    uncountedZeroStockLineCount: 1,
    uncountedHasStockLineCount: 1,
    varianceStorageQuantity: null,
    lines: [
      line({fifoUnitCost: 2.5, fifoValueChange: -5}),
      line({id: 'line-2', locationProductId: 'product-2', expectedStorageQuantity: 2, storageCountedQuantity: 4}),
      line({id: 'line-3', expectedStorageQuantity: 4, storageCountedQuantity: 4}),
      line({id: 'line-4', expectedStorageQuantity: 0, storageCountedQuantity: null}),
      line({id: 'line-5', expectedStorageQuantity: 9, storageCountedQuantity: null, fifoValueChange: -22.5})
    ],
    ...overrides
  } as StockCount)

  const productMap = new Map<string, LocationProduct>([
    ['product-1', {
      id: 'product-1', baseUnitId: 'each', lastPurchasePrice: 2.5, referenceNumber: 'GRN-2201', productGroupName: 'Grains'
    } as LocationProduct],
    ['product-2', {
      id: 'product-2', baseUnitId: 'each', lastPurchasePrice: 4, referenceNumber: 'OIL-1105', productGroupName: 'Oils'
    } as LocationProduct]
  ])

  const lineById = (id: string) => component.count().lines.find(item => item.id === id)!
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? ''
  const button = (label: string) =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'))
      .find(element => element.textContent?.includes(label)) ?? null

  const render = (reviewCount: StockCount = count()) => {
    fixture.componentRef.setInput('count', reviewCount)
    fixture.componentRef.setInput('productMap', productMap)
    fixture.detectChanges()
  }

  const resolveVariances = () => {
    component.updateSingleReason(lineById('line-1'), 'damaged')
    component.updateSingleReason(lineById('line-2'), 'found')
  }

  beforeEach(() => {
    jest.clearAllMocks()
    TestBed.configureTestingModule({
      providers: [
        {provide: StockCountService, useValue: stockCountService},
        {provide: StockMovementReasonService, useValue: stockMovementReasonService},
        {provide: UnitConversionGraphService, useValue: unitConversionGraphService},
        {provide: ScreenSizeService, useValue: {isTabletOrSmaller$: of(false)}}
      ]
    })
    fixture = TestBed.createComponent(StockCountReviewComponent)
    component = fixture.componentInstance
  })

  it('loads stock movement reasons and groups lines into the three review tabs', () => {
    render()

    expect(stockMovementReasonService.fetch).toHaveBeenCalled()
    expect(component.varianceLines().map(item => item.id)).toEqual(['line-1', 'line-2'])
    expect(component.zeroStockLines().map(item => item.id)).toEqual(['line-4'])
    expect(component.hasStockLines().map(item => item.id)).toEqual(['line-5'])
    expect(text()).toContain('Variances')
    expect(text()).toContain('Uncounted, zero stock')
    expect(text()).toContain('Uncounted, has stock')
  })

  it('renders signed variances with base unit labels and the FIFO note for decreases', () => {
    render()

    expect(text()).toContain('-2 Each')
    expect(text()).toContain('+2 Each')
    expect(text()).toContain('FIFO, consumed')
  })

  it('offers only reasons matching the variance direction', () => {
    render()

    expect(component.reasonOptions(lineById('line-1')).map(option => option.value)).toEqual(['damaged', 'theft'])
    expect(component.reasonOptions(lineById('line-2')).map(option => option.value)).toEqual(['found'])
  })

  it('defaults the count type to FULL and counts has-stock lines treated as zero in the post total', () => {
    render()

    expect(component.countType()).toBe(StockCountType.FULL)
    expect(component.postCount()).toBe(3)
    expect(button('Approve and post 3')).not.toBeNull()

    component.updateLineDecision(lineById('line-5'), StockCountUncountedDecision.IGNORE)
    expect(component.postCount()).toBe(2)

    component.updateLineDecision(lineById('line-5'), StockCountUncountedDecision.ZERO)
    component.countType.set(StockCountType.PARTIAL)
    expect(component.postCount()).toBe(2)
  })

  it('values variances at last purchase price for decreases and the entered unit cost for surpluses', () => {
    render()

    expect(component.lineValue(lineById('line-1'))).toBe(-5)
    expect(component.lineValue(lineById('line-2'))).toBeNull()

    component.updateUnitCost(lineById('line-2'), 6)
    expect(component.lineValue(lineById('line-2'))).toBe(12)
    expect(component.varianceValueChange()).toBe(7)
    expect(component.hasStockValueChange()).toBe(-22.5)
  })

  it('blocks approval until every variance has a reason', () => {
    render()

    expect(component.unresolvedLineCount()).toBe(2)
    expect(component.canApprove()).toBe(false)
    expect(text()).toContain('2 variance lines still need reasons')

    resolveVariances()
    component.updateUnitCost(lineById('line-2'), 6)
    fixture.detectChanges()

    expect(component.canApprove()).toBe(true)
    expect(button('Approve and post 3')!.disabled).toBe(false)
  })

  it('uses singular wording when exactly one variance line still needs a reason', () => {
    render()

    component.updateSingleReason(lineById('line-1'), 'damaged')
    fixture.detectChanges()

    expect(component.unresolvedLineCount()).toBe(1)
    expect(text()).toContain('1 variance line still needs reasons')
    expect(text()).not.toContain('1 variance lines')
  })

  it('requires split quantities to add up to the absolute variance', () => {
    render()
    const shortLine = lineById('line-1')

    component.expandSplits(shortLine)
    component.updateSplit(shortLine, 0, {stockMovementReasonId: 'damaged', storageQuantity: 1})
    component.updateSplit(shortLine, 1, {stockMovementReasonId: 'theft', storageQuantity: 2})
    fixture.detectChanges()

    expect(component.addsUp(shortLine)).toBe(false)
    expect(component.isResolved(shortLine)).toBe(false)
    expect(text()).toContain('3 of 2 Each')

    component.updateSplit(shortLine, 1, {storageQuantity: 1})
    fixture.detectChanges()

    expect(component.addsUp(shortLine)).toBe(true)
    expect(component.isResolved(shortLine)).toBe(true)
    expect(text()).toContain('Adds up')
  })

  it('collapses back to a single full-variance split when splits are removed', () => {
    render()
    const shortLine = lineById('line-1')

    component.expandSplits(shortLine)
    component.addSplit(shortLine)
    expect(component.draftFor(shortLine).splits).toHaveLength(3)

    component.removeSplit(shortLine, 2)
    component.removeSplit(shortLine, 1)

    expect(component.draftFor(shortLine).expanded).toBe(false)
    expect(component.draftFor(shortLine)).toEqual({
      splits: [{
        stockMovementReasonId: null,
        storageQuantity: 2,
        userProvidedQuantity: 2,
        unitId: 'each',
        storageUnitsPerUserProvidedUnit: 1
      }],
      expanded: false,
      unitCost: null,
      unitCostUnitId: 'each',
      unitCostStorageUnitsPerUserProvidedUnit: 1
    })
  })

  it('restores the Split action when the untouched split editor is collapsed', () => {
    render()
    const shortLine = lineById('line-1')

    component.expandSplits(shortLine)
    fixture.detectChanges()

    expect(button('Collapse')?.querySelector('.pi-chevron-up')).not.toBeNull()

    component.collapseSplits(shortLine)
    fixture.detectChanges()

    expect(component.draftFor(shortLine).expanded).toBe(false)
    expect(component.draftFor(shortLine).splits).toHaveLength(1)
    expect(button('Split')).not.toBeNull()
  })

  it('requires a positive unit cost for surplus lines', () => {
    render()
    resolveVariances()

    component.updateUnitCost(lineById('line-2'), 0)

    expect(component.isResolved(lineById('line-2'))).toBe(false)
    expect(component.canApprove()).toBe(false)
  })

  it('treats saved reasons as locked and only asks for missing surplus costs', () => {
    render(count({
      lines: [
        line({reasons: [{
          id: 'reason-1',
          stockMovementReasonId: 'damaged',
          userProvidedQuantity: 2,
          unitId: 'each',
          storageUnitsPerUserProvidedUnit: 1,
          storageQuantity: 2,
          surplusCost: null
        }]}),
        line({id: 'line-2', locationProductId: 'product-2', expectedStorageQuantity: 2, storageCountedQuantity: 4, reasons: [{
          id: 'reason-2',
          stockMovementReasonId: 'found',
          userProvidedQuantity: 2,
          unitId: 'each',
          storageUnitsPerUserProvidedUnit: 1,
          storageQuantity: 2,
          surplusCost: 3
        }]})
      ]
    }))

    expect(component.isResolved(lineById('line-1'))).toBe(true)
    expect(component.canEditUnitCost(lineById('line-2'))).toBe(false)
    expect(component.unitCost(lineById('line-2'))).toBe(3)
    expect(text()).toContain('Damaged')
    expect(button('Split')).toBeNull()
  })

  it('posts reason splits, surplus costs and uncounted decisions before approving', () => {
    let current = count()
    const respond = (lineId: string, updateLine: (target: StockCountLine) => StockCountLine) => {
      current = {...current, lines: current.lines.map(item => item.id === lineId ? updateLine(item) : item)}
      return current
    }
    stockCountService.addReasonSplit.mockImplementation((_id: string, lineId: string, body: {stockMovementReasonId: string, storageQuantity: number}, callbacks: Callbacks) =>
      callbacks.onSuccess(respond(lineId, target => ({
        ...target,
        reasons: [...target.reasons, {
          id: `reason-${lineId}`,
          stockMovementReasonId: body.stockMovementReasonId,
          userProvidedQuantity: body.storageQuantity,
          unitId: 'each',
          storageUnitsPerUserProvidedUnit: 1,
          storageQuantity: body.storageQuantity,
          surplusCost: null
        }]
      }))))
    stockCountService.saveSurplusCost.mockImplementation((_id: string, _lineId: string, _reasonId: string, _body: unknown, callbacks: Callbacks) =>
      callbacks.onSuccess(current))
    stockCountService.decideLine.mockImplementation((_id: string, _lineId: string, _body: unknown, callbacks: Callbacks) =>
      callbacks.onSuccess(current))
    stockCountService.approve.mockImplementation((_id: string, _body: unknown, callbacks: Callbacks) =>
      callbacks.onSuccess({...current, status: StockCountStatus.CLOSING}))
    const emitted: StockCount[] = []
    component.countUpdated.subscribe(updated => emitted.push(updated))
    render()
    resolveVariances()
    component.updateUnitCost(lineById('line-2'), 4)

    component.approveAndPost()

    expect(stockCountService.addReasonSplit).toHaveBeenNthCalledWith(1, 'count-1', 'line-1', {
      stockMovementReasonId: 'damaged',
      userProvidedQuantity: 2,
      unitId: 'each',
      storageUnitsPerUserProvidedUnit: 1,
      storageQuantity: 2
    }, expect.anything())
    expect(stockCountService.addReasonSplit).toHaveBeenNthCalledWith(2, 'count-1', 'line-2', expect.objectContaining({
      stockMovementReasonId: 'found',
      storageQuantity: 2
    }), expect.anything())
    expect(stockCountService.saveSurplusCost).toHaveBeenCalledTimes(1)
    expect(stockCountService.saveSurplusCost).toHaveBeenCalledWith('count-1', 'line-2', 'reason-line-2', {
      unitCost: 4,
      unitId: 'each',
      storageUnitsPerUserProvidedUnit: 1
    }, expect.anything())
    expect(stockCountService.decideLine).toHaveBeenCalledWith('count-1', 'line-4', {decision: StockCountUncountedDecision.ZERO}, expect.anything())
    expect(stockCountService.decideLine).toHaveBeenCalledWith('count-1', 'line-5', {decision: StockCountUncountedDecision.ZERO}, expect.anything())
    expect(stockCountService.approve).toHaveBeenCalledWith('count-1', {countType: StockCountType.FULL}, expect.anything())
    expect(emitted.at(-1)!.status).toBe(StockCountStatus.CLOSING)
    expect(component.submitting()).toBe(false)
  })

  it('skips decisions for a partial count and decisions that are already recorded', () => {
    stockCountService.approve.mockImplementation((_id: string, _body: unknown, callbacks: Callbacks) =>
      callbacks.onSuccess(count({status: StockCountStatus.CLOSING})))
    render(count({lines: [
      line({id: 'line-4', expectedStorageQuantity: 0, storageCountedQuantity: null, decision: StockCountUncountedDecision.ZERO}),
      line({id: 'line-5', expectedStorageQuantity: 9, storageCountedQuantity: null})
    ]}))

    component.approveAndPost()
    expect(stockCountService.decideLine).toHaveBeenCalledTimes(1)
    expect(stockCountService.decideLine).toHaveBeenCalledWith('count-1', 'line-5', {decision: StockCountUncountedDecision.ZERO}, expect.anything())

    jest.clearAllMocks()
    render(count({countType: StockCountType.PARTIAL, lines: [
      line({id: 'line-5', expectedStorageQuantity: 9, storageCountedQuantity: null})
    ]}))
    stockCountService.approve.mockImplementation((_id: string, _body: unknown, callbacks: Callbacks) =>
      callbacks.onSuccess(count({status: StockCountStatus.CLOSING})))

    component.approveAndPost()
    expect(stockCountService.decideLine).not.toHaveBeenCalled()
    expect(stockCountService.approve).toHaveBeenCalledWith('count-1', {countType: StockCountType.PARTIAL}, expect.anything())
  })

  it('stops the approval chain and unlocks the workspace when a step fails', () => {
    stockCountService.addReasonSplit.mockImplementation((_id: string, _lineId: string, _body: unknown, callbacks: Callbacks) =>
      callbacks.onFail!())
    render()
    resolveVariances()
    component.updateUnitCost(lineById('line-2'), 6)

    component.approveAndPost()

    expect(stockCountService.addReasonSplit).toHaveBeenCalledTimes(1)
    expect(stockCountService.approve).not.toHaveBeenCalled()
    expect(component.submitting()).toBe(false)
  })

  it('restores the ignore choice from recorded decisions on has-stock lines', () => {
    render(count({lines: [
      line({id: 'line-5', expectedStorageQuantity: 9, storageCountedQuantity: null, decision: StockCountUncountedDecision.IGNORE})
    ]}))

    expect(component.decisionFor(lineById('line-5'))).toBe(StockCountUncountedDecision.IGNORE)
    expect(component.postCount()).toBe(0)
  })

  it('shows predictive copy on the has-stock tab and hides the decision toggle for partial counts', () => {
    render()
    component.onTabChange(StockCountReviewTab.HAS_STOCK)
    fixture.detectChanges()

    expect(text()).toContain('Treating as zero posts')
    expect(text()).toContain('1 decrease to zero, reason Count Discrepancy')
    expect((fixture.nativeElement as HTMLElement).querySelector('p-select-button, p-selectbutton')).not.toBeNull()

    component.countType.set(StockCountType.PARTIAL)
    fixture.detectChanges()

    expect(text()).toContain('A partial count leaves these 1 line at their current stock.')
    expect((fixture.nativeElement as HTMLElement).querySelector('p-select-button, p-selectbutton')).toBeNull()
  })

  it('shows the reference and product group under each product name on every tab', () => {
    render()

    expect(text()).toContain('GRN-2201 · Grains')
    expect(text()).toContain('OIL-1105 · Oils')

    component.onTabChange(StockCountReviewTab.ZERO_STOCK)
    fixture.detectChanges()
    expect(text()).toContain('GRN-2201 · Grains')

    component.onTabChange(StockCountReviewTab.HAS_STOCK)
    fixture.detectChanges()
    expect(text()).toContain('GRN-2201 · Grains')
  })
  it('sends the count back and emits the reopened count', () => {
    const reopened = count({status: StockCountStatus.OPEN})
    stockCountService.sendBack.mockImplementation((_id: string, callbacks: Callbacks) => callbacks.onSuccess(reopened))
    const sentBack: StockCount[] = []
    component.sentBack.subscribe(updated => sentBack.push(updated))
    render()

    button('Send back')!.click()

    expect(stockCountService.sendBack).toHaveBeenCalledWith('count-1', expect.anything())
    expect(sentBack).toEqual([reopened])
  })

  it('locks every action once the count has left review', () => {
    render(count({status: StockCountStatus.CLOSING}))

    expect(component.editable()).toBe(false)
    expect(button('Send back')!.disabled).toBe(true)
    expect(button('Approve and post')!.disabled).toBe(true)
  })
})
