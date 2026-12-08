import {inject, Injectable} from '@angular/core'
import {Subscription} from 'rxjs'
import {ProductService} from '../../../cross-tier/retail/product/product.service'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {ApiRequestContext} from '../../../util/base-api/api-request-config'
import {ProductBarcodeService} from '../product-barcode/product-barcode.service'
import {OrganizationProductSearchService} from './organization-product-search.service'
import {OrganizationProduct} from './organization-product.model'
import {OrganizationProductStore} from './organization-product.store'

@Injectable({providedIn: 'root'})
export class OrganizationProductService extends ProductService<OrganizationProduct> {

  private readonly organizationProductSearchService = inject(OrganizationProductSearchService)
  private readonly productBarcodeService = inject(ProductBarcodeService)

  constructor(protected override readonly store: OrganizationProductStore) {
    super(store)
  }

  createWithBarcodes(
    product: Partial<OrganizationProduct>,
    callbacks?: ApiCallbacks<OrganizationProduct>
  ): Subscription {
    return this.postRequest({body: product, callbacks, config: {urlSuffix: 'with-barcodes'}})
  }

  override finishSavingWithSuccess(savedProduct: OrganizationProduct, request?: ApiRequestContext): void {
    const {persistedBarcodes, ...productWithoutBarcodes} = savedProduct
    super.finishSavingWithSuccess(productWithoutBarcodes, request)
    this.organizationProductSearchService.pushToPaginatedEntities([productWithoutBarcodes])
    if (persistedBarcodes?.length) {
      this.productBarcodeService.finishSavingWithSuccess(persistedBarcodes, {config: {upsertOnSuccess: true}})
    }
  }
}
