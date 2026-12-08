import {RefusedBarcode} from '../../../api/location-level/retail/product-lookup/refused-barcode.model'
import {
  barcodesWithinOneRequest,
  MAX_DISTINCT_BARCODES_PER_SCAN_REQUEST,
  normalizeScannedBarcode,
  unregisteredBarcodeScansOf
} from './scanned-barcodes'

describe('scanned barcodes', () => {

  it('normalizes a scan the way the server does, so a refusal it names matches the held scan', () => {
    expect(normalizeScannedBarcode(' 4006381333931 ')).toBe('4006381333931')
    expect(normalizeScannedBarcode('40063  81333931')).toBe('40063 81333931')
  })

  it('sends at most the distinct barcodes one request takes, repeats included, keeping the rest for later', () => {
    const atTheLimit = Array.from({length: MAX_DISTINCT_BARCODES_PER_SCAN_REQUEST}, (_, index) => `barcode-${index}`)
    const heldBarcodeValues = [...atTheLimit, 'barcode-0', 'barcode-over-the-limit', 'barcode-1']

    expect(barcodesWithinOneRequest(heldBarcodeValues)).toEqual([...atTheLimit, 'barcode-0'])
  })

  it('counts how often each registrable refused barcode was sent, leaving out unregistrable ones', () => {
    const refusedBarcodes: RefusedBarcode[] = [
      {barcodeValue: '5901234123457', refusalMessage: 'not registered', canRegisterBarcode: true},
      {barcodeValue: '4006381333932', refusalMessage: 'check digit', canRegisterBarcode: false}
    ]
    const sentBarcodeValues = ['5901234123457', '4006381333931', '5901234123457', '4006381333932']

    expect(unregisteredBarcodeScansOf(refusedBarcodes, sentBarcodeValues))
      .toEqual([{barcodeValue: '5901234123457', scanCount: 2}])
  })
})
