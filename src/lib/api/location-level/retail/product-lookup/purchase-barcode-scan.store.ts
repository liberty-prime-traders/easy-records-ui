import {Injectable} from '@angular/core'
import {BaseStore, createBaseStore} from '../../../util/base-api/base.store'
import {PurchaseBarcodeScansEntity} from './purchase-barcode-scans.model'

@Injectable({providedIn: 'root'})
export class PurchaseBarcodeScanStore extends createBaseStore<PurchaseBarcodeScansEntity>()
  implements BaseStore<PurchaseBarcodeScansEntity> {
  readonly basePath = 'location-products/scan-for-purchase'
}
