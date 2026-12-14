import {HttpParams} from '@angular/common/http'
import {Injectable} from '@angular/core'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {BaseService} from '../../../util/base-api/base.service'
import {PurchaseBarcodeScans, PurchaseBarcodeScansEntity} from './purchase-barcode-scans.model'
import {PurchaseBarcodeScanStore} from './purchase-barcode-scan.store'

interface PurchaseBarcodeScanParams {
  barcodeValues: string[]
}

@Injectable({providedIn: 'root'})
export class PurchaseBarcodeScanService extends BaseService<PurchaseBarcodeScansEntity> {

  constructor(protected override readonly store: PurchaseBarcodeScanStore) {
    super(store)
  }

  findScannedProducts(barcodeValues: string[], callbacks: ApiCallbacks<PurchaseBarcodeScans>) {
    return this.refetchRequest({params: {barcodeValues}, callbacks})
  }

  override prepareResponse() {
    return null
  }

  protected override appendHttpParams(httpParams: HttpParams, params: PurchaseBarcodeScanParams): HttpParams {
    return params.barcodeValues.reduce(
      (barcodeParams, barcodeValue) => barcodeParams.append('barcodeValues', barcodeValue),
      httpParams
    )
  }
}
