import {HttpErrorResponse} from '@angular/common/http'
import {signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {SaleActivityService} from '../../../../../api/location-level/retail/sale_activity/sale-activity.service'
import {defaultSaleSession} from '../../../../../api/location-level/retail/sale_session/sale-session-default.value'
import {SaleSession} from '../../../../../api/location-level/retail/sale_session/sale-session.model'
import {SaleSessionService} from '../../../../../api/location-level/retail/sale_session/sale-session.service'
import {ApiCallbacks} from '../../../../../api/util/base-api/api-callbacks'
import {RefusedScanBatch, SaleFormContext} from './sale-form-context'

describe('SaleFormContext held scans', () => {
  let saleFormContext: SaleFormContext
  let updateSaleLines: jest.Mock
  let refusedScanBatches: RefusedScanBatch[]
  const sessionRequestLoading = signal(false)

  const sentBarcodes = (callIndex: number): string[] =>
    updateSaleLines.mock.calls[callIndex][0].barcodesToAddOrIncrement
  const sentScanBatchId = (callIndex: number): string => updateSaleLines.mock.calls[callIndex][0].scanBatchId
  const callbacksOf = (callIndex: number): ApiCallbacks<SaleSession> => updateSaleLines.mock.calls[callIndex][1]
  const sessionRefusing = (...refusedBarcodes: {barcodeValue: string, canRegisterBarcode: boolean}[]): SaleSession => ({
    ...defaultSaleSession(),
    id: 'session-1',
    refusedBarcodes: refusedBarcodes.map(refusedBarcode => ({...refusedBarcode, refusalMessage: 'refused'}))
  })

  const holdScans = (...barcodeValues: string[]) =>
    barcodeValues.forEach(barcodeValue => saleFormContext.holdScan(barcodeValue))

  beforeEach(() => {
    updateSaleLines = jest.fn()
    refusedScanBatches = []
    sessionRequestLoading.set(false)
    TestBed.configureTestingModule({
      providers: [
        {provide: SaleSessionService, useValue: {updateSaleLines, selectLoading: sessionRequestLoading}},
        {provide: SaleActivityService, useValue: {refreshIfLoaded: jest.fn()}}
      ]
    })
    saleFormContext = TestBed.inject(SaleFormContext)
    saleFormContext.refusedScanBatches.subscribe(refusedScanBatch => refusedScanBatches.push(refusedScanBatch))
    saleFormContext.loadSession({...defaultSaleSession(), id: 'session-1'})
  })

  it('sends the scans held during a request together once it returns, normalized', () => {
    sessionRequestLoading.set(true)
    holdScans(' 4006381333931 ', '036000291452')
    TestBed.tick()
    expect(updateSaleLines).not.toHaveBeenCalled()

    sessionRequestLoading.set(false)
    TestBed.tick()

    expect(updateSaleLines).toHaveBeenCalledTimes(1)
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
    expect(updateSaleLines).toHaveBeenCalledTimes(1)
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
    expect(updateSaleLines).toHaveBeenCalledTimes(1)

    holdScans('036000291452')
    TestBed.tick()

    expect(updateSaleLines).toHaveBeenCalledTimes(2)
    expect(sentBarcodes(1)).toEqual(['4006381333931'])
    expect(sentScanBatchId(1)).toBe(sentScanBatchId(0))

    sessionRequestLoading.set(true)
    callbacksOf(1).onSuccess!(sessionRefusing())
    sessionRequestLoading.set(false)
    TestBed.tick()

    expect(updateSaleLines).toHaveBeenCalledTimes(3)
    expect(sentBarcodes(2)).toEqual(['036000291452'])
    expect(sentScanBatchId(2)).not.toBe(sentScanBatchId(0))
  })

  it('forgets a failed batch when another session loads', () => {
    holdScans('4006381333931')
    TestBed.tick()
    callbacksOf(0).onFail!(new HttpErrorResponse({status: 504, error: {message: 'Gateway timeout'}}))

    saleFormContext.loadSession({...defaultSaleSession(), id: 'session-2'})
    TestBed.tick()

    expect(updateSaleLines).toHaveBeenCalledTimes(1)
  })

  it('forgets held scans when another session loads', () => {
    sessionRequestLoading.set(true)
    holdScans('4006381333931')

    saleFormContext.loadSession({...defaultSaleSession(), id: 'session-2'})
    sessionRequestLoading.set(false)
    TestBed.tick()

    expect(updateSaleLines).not.toHaveBeenCalled()
  })
})
