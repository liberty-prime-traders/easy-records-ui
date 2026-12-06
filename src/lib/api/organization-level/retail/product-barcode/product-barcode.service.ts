import {Injectable} from '@angular/core'
import {EntityId} from '@ngrx/signals/entities'
import {Subscription} from 'rxjs'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {MultimapBaseService} from '../../../util/base-api/multimap-base.service'
import {ProductBarcode} from './product-barcode.model'
import {ProductBarcodeStore} from './product-barcode.store'

export interface ProductBarcodeAttachPayload {
  barcodeValue: string
}

@Injectable({providedIn: 'root'})
export class ProductBarcodeService extends MultimapBaseService<ProductBarcode, ProductBarcodeAttachPayload> {

  protected override keyPath: keyof ProductBarcode = 'orgProductId'

  constructor(protected override readonly store: ProductBarcodeStore) {
    super(store)
  }

  attach(orgProductId: EntityId, barcodeValue: string, callbacks?: ApiCallbacks<ProductBarcode>): Subscription {
    return this.post({barcodeValue}, callbacks, orgProductId)
  }

  expire(productBarcodeId: string, callbacks?: ApiCallbacks<ProductBarcode>): Subscription {
    return this.putRequest({callbacks, id: productBarcodeId, config: {urlSuffix: 'expire'}})
  }
}
