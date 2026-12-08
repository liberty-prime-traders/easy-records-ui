import {RefusedBarcode} from './refused-barcode.model'
import {BaseModel} from '../../../util/base-api/base.model'
import {ProductForPurchase} from './product-for-purchase.model'

export interface ScannedProductForPurchase {
  barcodeValue: string
  productForPurchase: ProductForPurchase
}

export interface PurchaseBarcodeScans {
  foundProducts: ScannedProductForPurchase[]
  refusedBarcodes: RefusedBarcode[]
}

// Only the base store's type constraint; the scans are never stored, so the id is never read
export type PurchaseBarcodeScansEntity = PurchaseBarcodeScans & BaseModel
