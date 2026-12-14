import {RefusedBarcode} from '../../../api/location-level/retail/product-lookup/refused-barcode.model'

export const MAX_DISTINCT_BARCODES_PER_SCAN_REQUEST = 100

export interface UnregisteredBarcodeScan {
  barcodeValue: string
  scanCount: number
}

export const normalizeScannedBarcode = (barcodeValue: string): string => barcodeValue.replace(/\s+/g, ' ').trim()

export function barcodesWithinOneRequest(heldBarcodeValues: string[]): string[] {
  const distinctBarcodeValues = new Set<string>()
  const barcodeValuesWithinOneRequest: string[] = []
  for (const heldBarcodeValue of heldBarcodeValues) {
    distinctBarcodeValues.add(heldBarcodeValue)
    if (distinctBarcodeValues.size > MAX_DISTINCT_BARCODES_PER_SCAN_REQUEST) {
      break
    }
    barcodeValuesWithinOneRequest.push(heldBarcodeValue)
  }
  return barcodeValuesWithinOneRequest
}

export function unregisteredBarcodeScansOf(
  refusedBarcodes: RefusedBarcode[],
  sentBarcodeValues: string[]
): UnregisteredBarcodeScan[] {
  return refusedBarcodes
    .filter(refusedBarcode => refusedBarcode.canRegisterBarcode)
    .map(refusedBarcode => ({
      barcodeValue: refusedBarcode.barcodeValue,
      scanCount: sentBarcodeValues.filter(sentBarcodeValue => sentBarcodeValue === refusedBarcode.barcodeValue).length
    }))
}
