import {HttpErrorResponse} from '@angular/common/http'
import {signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {ProductForPurchase} from '../../../../../../api/location-level/retail/product-lookup/product-for-purchase.model'
import {PurchaseStatus} from '../../../../../../api/location-level/retail/purchase/purchase-status.enum'
import {PurchaseActivityService} from '../../../../../../api/location-level/retail/purchase_activity/purchase-activity.service'
import {defaultPurchaseSession} from '../../../../../../api/location-level/retail/purchase_session/purchase-session-default.value'
import {PurchaseSession, PurchaseSessionLine} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.model'
import {PurchaseSessionService} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {ApiCallbacks} from '../../../../../../api/util/base-api/api-callbacks'
import {PurchaseFormContext, RefusedScanBatch} from './purchase-form-context'

const sessionLine = (overrides: Partial<PurchaseSessionLine> = {}): PurchaseSessionLine => ({
  identity: {transientId: 'line-1'},
  locationProductId: 'product-1',
  productLabel: 'Drinks - Cola - P1',
  productPrintLabel: 'P1',
  productActive: true,
  referenceNumber: 'P1',
  baseUnitId: 'unit-base',
  unitId: 'unit-case',
  storageUnitsPerUserProvidedUnit: 12,
  userProvidedQuantityOrdered: 2,
  unitCost: 10.5,
  lineTotal: 21,
  ...overrides
})

const sessionWithLine = (): PurchaseSession => {
  const defaultSession = defaultPurchaseSession()
  return {
    ...defaultSession,
    id: 'session-1',
    createdBy: 'Creator',
    header: {
      ...defaultSession.header,
      supplierId: 'supplier-1',
      supplierName: 'Supplier One',
      notes: 'Call before delivery',
      dateOrdered: '2026-02-01T10:00:00+03:00',
      orderedById: 'user-1',
      orderedBy: 'Buyer One'
    },
    lines: [sessionLine()],
    uiOptions: {
      ...defaultSession.uiOptions,
      canAddLines: true,
      canEditLines: true,
      canSaveDraft: true,
      canPlaceOrder: true
    }
  }
}

const productForPurchase = (overrides: Partial<ProductForPurchase> = {}): ProductForPurchase => ({
  id: 'product-2',
  baseUnitId: 'unit-each',
  lastPurchasePrice: 4.5,
  referenceNumber: 'P2',
  productName: 'Water',
  productGroupName: 'Drinks',
  orgProductId: 'org-product-2',
  ...overrides
} as ProductForPurchase)

describe('PurchaseFormContext held scans', () => {
  let purchaseFormContext: PurchaseFormContext
  let updatePurchaseLines: jest.Mock
  let refusedScanBatches: RefusedScanBatch[]
  const sessionRequestLoading = signal(false)

  const sentBarcodes = (callIndex: number): string[] =>
    updatePurchaseLines.mock.calls[callIndex][0].barcodesToAddOrIncrement
  const sentScanBatchId = (callIndex: number): string => updatePurchaseLines.mock.calls[callIndex][0].scanBatchId
  const callbacksOf = (callIndex: number): ApiCallbacks<PurchaseSession> => updatePurchaseLines.mock.calls[callIndex][1]
  const sessionRefusing = (...refusedBarcodes: {barcodeValue: string, canRegisterBarcode: boolean}[]): PurchaseSession => ({
    ...defaultPurchaseSession(),
    id: 'session-1',
    refusedBarcodes: refusedBarcodes.map(refusedBarcode => ({...refusedBarcode, refusalMessage: 'refused'}))
  })

  const holdScans = (...barcodeValues: string[]) =>
    barcodeValues.forEach(barcodeValue => purchaseFormContext.holdScan(barcodeValue))

  beforeEach(() => {
    updatePurchaseLines = jest.fn()
    refusedScanBatches = []
    sessionRequestLoading.set(false)
    TestBed.configureTestingModule({
      providers: [
        PurchaseFormContext,
        {provide: PurchaseSessionService, useValue: {updatePurchaseLines, selectLoading: sessionRequestLoading}},
        {provide: PurchaseActivityService, useValue: {refreshIfLoaded: jest.fn(), clear: jest.fn()}}
      ]
    })
    purchaseFormContext = TestBed.inject(PurchaseFormContext)
    purchaseFormContext.refusedScanBatches.subscribe(refusedScanBatch => refusedScanBatches.push(refusedScanBatch))
    purchaseFormContext.loadSession({...defaultPurchaseSession(), id: 'session-1'})
  })

  it('sends the scans held during a request together once it returns, normalized', () => {
    sessionRequestLoading.set(true)
    holdScans(' 4006381333931 ', '036000291452')
    TestBed.tick()
    expect(updatePurchaseLines).not.toHaveBeenCalled()

    sessionRequestLoading.set(false)
    TestBed.tick()

    expect(updatePurchaseLines).toHaveBeenCalledTimes(1)
    expect(sentBarcodes(0)).toEqual(['4006381333931', '036000291452'])
  })

  it('emits the barcodes the session refused with what was sent, resending none of them', () => {
    holdScans('5901234123457', '4006381333931', '4006381333932', '5901234123457')
    TestBed.tick()

    callbacksOf(0).onSuccess!(sessionRefusing(
      {barcodeValue: '5901234123457', canRegisterBarcode: true},
      {barcodeValue: '4006381333932', canRegisterBarcode: false}
    ))
    TestBed.tick()

    expect(refusedScanBatches).toEqual([
      {
        refusedBarcodes: [
          expect.objectContaining({barcodeValue: '5901234123457', canRegisterBarcode: true}),
          expect.objectContaining({barcodeValue: '4006381333932', canRegisterBarcode: false})
        ],
        sentBarcodeValues: ['5901234123457', '4006381333931', '4006381333932', '5901234123457']
      }
    ])
    expect(updatePurchaseLines).toHaveBeenCalledTimes(1)
  })

  it('emits nothing when the session refused no scan', () => {
    holdScans('4006381333931')
    TestBed.tick()

    callbacksOf(0).onSuccess!(sessionRefusing())

    expect(refusedScanBatches).toEqual([])
  })

  it('resends a failed batch alone under its own id with the next scan, then sends that scan in a new batch', () => {
    holdScans('4006381333931')
    TestBed.tick()

    callbacksOf(0).onFail!(new HttpErrorResponse({status: 504, error: {message: 'Gateway timeout'}}))
    TestBed.tick()
    expect(updatePurchaseLines).toHaveBeenCalledTimes(1)

    holdScans('036000291452')
    TestBed.tick()

    expect(updatePurchaseLines).toHaveBeenCalledTimes(2)
    expect(sentBarcodes(1)).toEqual(['4006381333931'])
    expect(sentScanBatchId(1)).toBe(sentScanBatchId(0))

    sessionRequestLoading.set(true)
    callbacksOf(1).onSuccess!(sessionRefusing())
    sessionRequestLoading.set(false)
    TestBed.tick()

    expect(updatePurchaseLines).toHaveBeenCalledTimes(3)
    expect(sentBarcodes(2)).toEqual(['036000291452'])
    expect(sentScanBatchId(2)).not.toBe(sentScanBatchId(0))
  })

  it('forgets a failed batch when another session loads', () => {
    holdScans('4006381333931')
    TestBed.tick()
    callbacksOf(0).onFail!(new HttpErrorResponse({status: 504, error: {message: 'Gateway timeout'}}))

    purchaseFormContext.loadSession({...defaultPurchaseSession(), id: 'session-2'})
    TestBed.tick()

    expect(updatePurchaseLines).toHaveBeenCalledTimes(1)
  })

  it('forgets held scans when another session loads', () => {
    sessionRequestLoading.set(true)
    holdScans('4006381333931')

    purchaseFormContext.loadSession({...defaultPurchaseSession(), id: 'session-2'})
    sessionRequestLoading.set(false)
    TestBed.tick()

    expect(updatePurchaseLines).not.toHaveBeenCalled()
  })
})

describe('PurchaseFormContext session state', () => {
  let purchaseFormContext: PurchaseFormContext
  let updatePurchaseLines: jest.Mock
  let updateHeader: jest.Mock
  let startNewSession: jest.Mock
  let purchaseActivityService: {refreshIfLoaded: jest.Mock, clear: jest.Mock}

  beforeEach(() => {
    updatePurchaseLines = jest.fn()
    updateHeader = jest.fn()
    startNewSession = jest.fn()
    purchaseActivityService = {refreshIfLoaded: jest.fn(), clear: jest.fn()}
    TestBed.configureTestingModule({
      providers: [
        PurchaseFormContext,
        {
          provide: PurchaseSessionService,
          useValue: {
            updatePurchaseLines,
            updateHeader,
            startNewSession,
            selectLoading: signal(false)
          }
        },
        {provide: PurchaseActivityService, useValue: purchaseActivityService}
      ]
    })
    purchaseFormContext = TestBed.inject(PurchaseFormContext)
  })

  it('loads session header and lines into the form model', () => {
    const session = sessionWithLine()
    purchaseFormContext.loadSession(session)

    expect(purchaseFormContext.isSessionMode()).toBe(true)
    expect(purchaseFormContext.sessionStarted()).toBe(true)
    expect(purchaseFormContext.supplierId()).toBe('supplier-1')
    expect(purchaseFormContext.purchaseForm.generalFields().value()).toMatchObject({
      supplierId: 'supplier-1',
      supplierName: 'Supplier One',
      notes: 'Call before delivery',
      orderedById: 'user-1',
      orderedBy: 'Buyer One',
      sessionBacked: true,
      sessionStarted: true
    })
    expect(purchaseFormContext.purchaseLinesArray()).toEqual([
      expect.objectContaining({
        rowKey: 'transient:line-1',
        identity: {transientId: 'line-1'},
        locationProductId: 'product-1',
        productLabel: 'Drinks - Cola - P1',
        quantityOrdered: 2,
        unitCost: 10.5,
        lineTotal: 21,
        gridPriority: 0
      })
    ])
    expect(purchaseActivityService.refreshIfLoaded).toHaveBeenCalledWith('session-1')
  })

  it('keeps header date and ordered-by disabled until the session has started, then enables them', () => {
    purchaseFormContext.startNewPurchase()
    expect(purchaseFormContext.purchaseForm.generalFields.dateOrdered().disabled()).toBe(true)
    expect(purchaseFormContext.purchaseForm.generalFields.orderedById().disabled()).toBe(true)

    purchaseFormContext.loadSession(sessionWithLine())
    expect(purchaseFormContext.purchaseForm.generalFields.dateOrdered().disabled()).toBe(false)
    expect(purchaseFormContext.purchaseForm.generalFields.orderedById().disabled()).toBe(false)
  })

  it('clears activity instead of refreshing it when an ordered session response loads', () => {
    const session = sessionWithLine()
    purchaseFormContext.loadSession(session)
    purchaseActivityService.refreshIfLoaded.mockClear()
    purchaseActivityService.clear.mockClear()

    purchaseFormContext.loadSession({
      ...session,
      purchaseId: 'purchase-1',
      purchaseStatus: PurchaseStatus.ORDERED
    })

    expect(purchaseActivityService.refreshIfLoaded).not.toHaveBeenCalled()
    expect(purchaseActivityService.clear).toHaveBeenCalled()
  })

  it('sends explicit nulls when clearing optional header fields and reloads the returned session', () => {
    const session = sessionWithLine()
    purchaseFormContext.loadSession(session)

    purchaseFormContext.updateSessionHeader({notes: null, dateOrdered: null, orderedById: null})

    expect(updateHeader).toHaveBeenCalledWith(
      {notes: null, dateOrdered: null, orderedById: null},
      expect.objectContaining({onSuccess: expect.any(Function)})
    )

    const callbacks = updateHeader.mock.calls[0][1] as ApiCallbacks<PurchaseSession>
    const updatedSession: PurchaseSession = {
      ...session,
      header: {...session.header, notes: null, dateOrdered: null, orderedById: null, orderedBy: null}
    }
    callbacks.onSuccess!(updatedSession)

    expect(purchaseFormContext.purchaseSession().header.notes).toBeNull()
    expect(purchaseFormContext.purchaseForm.generalFields().value()).toMatchObject({
      notes: '',
      dateOrdered: null,
      orderedById: '',
      orderedBy: ''
    })
  })

  it('sends a line addition with the backend quantity field, base unit and default cost', () => {
    purchaseFormContext.loadSession(sessionWithLine())

    purchaseFormContext.addProductOrIncrementLine(productForPurchase(), 3)

    const request = updatePurchaseLines.mock.calls[0][0]
    expect(request.additions).toEqual([{
      locationProductId: 'product-2',
      userProvidedQuantityOrdered: 3,
      unitId: 'unit-each',
      unitCost: 4.5
    }])
    expect(request.updates).toEqual([])
    expect(request.removals).toEqual([])
  })

  it('increments an existing product locally and sends its changed quantity as an update', () => {
    purchaseFormContext.loadSession(sessionWithLine())

    purchaseFormContext.addProductOrIncrementLine(productForPurchase({
      id: 'product-1',
      baseUnitId: 'unit-case',
      lastPurchasePrice: 10.5
    }), 2)

    expect(purchaseFormContext.purchaseLinesArray()[0]).toMatchObject({
      quantityOrdered: 4,
      lineTotal: 42
    })
    const request = updatePurchaseLines.mock.calls[0][0]
    expect(request.additions).toEqual([])
    expect(request.updates).toEqual([{
      identity: {transientId: 'line-1'},
      userProvidedQuantityOrdered: 4,
      unitId: 'unit-case',
      unitCost: 10.5
    }])
  })

  it('sends changed quantity and cost for an edited session line and recalculates its total', () => {
    purchaseFormContext.loadSession(sessionWithLine())
    const line = purchaseFormContext.purchaseLinesArray()[0]

    purchaseFormContext.updatePurchaseLine({...line, quantityOrdered: 5, unitCost: 12})

    expect(purchaseFormContext.purchaseLinesArray()[0]).toMatchObject({
      quantityOrdered: 5,
      unitCost: 12,
      lineTotal: 60
    })
    const request = updatePurchaseLines.mock.calls[0][0]
    expect(request.additions).toEqual([])
    expect(request.updates).toEqual([{
      identity: {transientId: 'line-1'},
      userProvidedQuantityOrdered: 5,
      unitId: 'unit-case',
      unitCost: 12
    }])
    expect(request.removals).toEqual([])
  })

  it('removes a session line by identity without also sending it as an update', () => {
    purchaseFormContext.loadSession(sessionWithLine())
    const line = purchaseFormContext.purchaseLinesArray()[0]
    purchaseFormContext.purchaseForm.purchaseLines().value.update(lines =>
      lines.map(existingLine => ({...existingLine, quantityOrdered: 7}))
    )

    purchaseFormContext.removePurchaseLine(line)

    const request = updatePurchaseLines.mock.calls[0][0]
    expect(request.updates).toEqual([])
    expect(request.removals).toEqual([{transientId: 'line-1'}])
  })

  it('runs a new legacy purchase without session requests', () => {
    purchaseFormContext.startLegacyPurchase()

    expect(purchaseFormContext.isSessionMode()).toBe(false)
    expect(purchaseFormContext.sessionStarted()).toBe(false)
    expect(purchaseFormContext.purchaseForm.generalFields().value()).toMatchObject({
      sessionBacked: false,
      sessionStarted: false
    })
    expect(purchaseFormContext.purchaseForm.generalFields.dateOrdered().disabled()).toBe(false)
    expect(purchaseFormContext.purchaseForm.generalFields.orderedById().disabled()).toBe(false)
    expect(purchaseFormContext.canAddLines()).toBe(true)
  })

  it('adds, increments, edits and removes legacy lines locally', () => {
    purchaseFormContext.startLegacyPurchase()

    purchaseFormContext.addProductOrIncrementLine(productForPurchase(), 3)
    expect(purchaseFormContext.purchaseLinesArray()).toEqual([
      expect.objectContaining({
        locationProductId: 'product-2',
        quantityOrdered: 3,
        unitCost: 4.5,
        lineTotal: 13.5
      })
    ])
    expect(purchaseFormContext.keysForLinesBeingEdited()).toEqual({'product:product-2': true})

    purchaseFormContext.addProductOrIncrementLine(productForPurchase(), 2)
    const incrementedLine = purchaseFormContext.purchaseLinesArray()[0]
    expect(incrementedLine).toMatchObject({quantityOrdered: 5, lineTotal: 22.5})

    purchaseFormContext.updatePurchaseLine({...incrementedLine, quantityOrdered: 7, unitCost: 5})
    expect(purchaseFormContext.purchaseLinesArray()[0]).toMatchObject({
      quantityOrdered: 7,
      unitCost: 5,
      lineTotal: 35
    })

    purchaseFormContext.removePurchaseLine(purchaseFormContext.purchaseLinesArray()[0])
    expect(purchaseFormContext.purchaseLinesArray()).toEqual([])
    expect(purchaseFormContext.getSavableFormValue()).toMatchObject({
      linesToAdd: [],
      linesToUpdate: [],
      linesToRemove: []
    })
    expect(updatePurchaseLines).not.toHaveBeenCalled()
  })
})
