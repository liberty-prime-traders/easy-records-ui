import {HttpErrorResponse} from '@angular/common/http'
import {TestBed} from '@angular/core/testing'
import {MessageService} from 'primeng/api'
import {ApiCallbacks} from '../../../../../api/util/base-api/api-callbacks'
import {ProductBarcodeService} from '../../../../../api/organization-level/retail/product-barcode/product-barcode.service'
import {ScannedBarcodeRegistrationComponent} from './scanned-barcode-registration.component'

describe('ScannedBarcodeRegistrationComponent', () => {
  let scannedBarcodeRegistration: ScannedBarcodeRegistrationComponent
  let productBarcodeService: jasmine.SpyObj<ProductBarcodeService>
  let messageService: jasmine.SpyObj<MessageService>

  beforeEach(() => {
    productBarcodeService = jasmine.createSpyObj<ProductBarcodeService>('ProductBarcodeService', ['attach'])
    messageService = jasmine.createSpyObj<MessageService>('MessageService', ['add'])
    TestBed.configureTestingModule({
      providers: [
        {provide: ProductBarcodeService, useValue: productBarcodeService},
        {provide: MessageService, useValue: messageService}
      ]
    })
    scannedBarcodeRegistration = TestBed.runInInjectionContext(() => new ScannedBarcodeRegistrationComponent())
  })

  it('lists each offered barcode once, adding up its scans, with the first one active', () => {
    scannedBarcodeRegistration.offer([{barcodeValue: '5901234123457', scanCount: 1}])
    scannedBarcodeRegistration.offer([
      {barcodeValue: '96385074', scanCount: 1},
      {barcodeValue: '5901234123457', scanCount: 2}
    ])

    expect(scannedBarcodeRegistration.unregisteredBarcodeValues()).toEqual(['5901234123457', '96385074'])
    expect(scannedBarcodeRegistration.activeBarcodeValue()).toBe('5901234123457')
    expect(scannedBarcodeRegistration.isOpen()).toBeTrue()
    expect(scannedBarcodeRegistration.register('milk-org-product')).toBe(3)
  })

  it('registers the chosen barcode, then moves on to the next and closes once none are left', () => {
    scannedBarcodeRegistration.offer([
      {barcodeValue: '5901234123457', scanCount: 1},
      {barcodeValue: '96385074', scanCount: 2}
    ])
    scannedBarcodeRegistration.choose('96385074')

    expect(scannedBarcodeRegistration.register('tea-org-product')).toBe(2)
    expect(productBarcodeService.attach)
      .toHaveBeenCalledOnceWith('tea-org-product', '96385074', jasmine.any(Object))
    expect(scannedBarcodeRegistration.activeBarcodeValue()).toBe('5901234123457')

    scannedBarcodeRegistration.skip('5901234123457')
    expect(scannedBarcodeRegistration.isOpen()).toBeFalse()
  })

  it('registers nothing when no barcode waits', () => {
    expect(scannedBarcodeRegistration.register('milk-org-product')).toBe(0)
    expect(productBarcodeService.attach).not.toHaveBeenCalled()
  })

  it('dismissing drops every offered barcode', () => {
    scannedBarcodeRegistration.offer([{barcodeValue: '5901234123457', scanCount: 1}])

    scannedBarcodeRegistration.dismiss()

    expect(scannedBarcodeRegistration.unregisteredBarcodeValues()).toEqual([])
  })

  it('says so when the barcode could not be attached', () => {
    scannedBarcodeRegistration.offer([{barcodeValue: '5901234123457', scanCount: 1}])
    scannedBarcodeRegistration.register('milk-org-product')
    const attachCallbacks = productBarcodeService.attach.calls.mostRecent().args[2] as ApiCallbacks<unknown>

    attachCallbacks.onFail!(new HttpErrorResponse({status: 409, error: {message: 'Barcode already registered'}}))

    expect(messageService.add).toHaveBeenCalledOnceWith(
      jasmine.objectContaining({summary: 'Barcode 5901234123457 was not registered'})
    )
  })
})
