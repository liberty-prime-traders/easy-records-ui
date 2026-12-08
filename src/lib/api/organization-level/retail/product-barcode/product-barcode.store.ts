import {Injectable} from '@angular/core'
import {BaseStore, createBaseStore} from '../../../util/base-api/base.store'
import {ProductBarcode} from './product-barcode.model'

@Injectable({providedIn: 'root'})
export class ProductBarcodeStore
  extends createBaseStore<ProductBarcode>()
  implements BaseStore<ProductBarcode> {

  readonly basePath = 'product-barcodes'
}
