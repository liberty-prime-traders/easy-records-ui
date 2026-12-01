import {inject, Injectable} from '@angular/core'
import {ProductForSale} from '../../../../../api/location-level/retail/product-lookup/product-for-sale.model'
import {
  SaleProductLookupQuickSearchService
} from '../../../../../api/location-level/retail/product-lookup/sale-product-lookup-quick-search.service'
import {ProductLookupFilterService} from '../product-lookup-filter.service'

@Injectable()
export class SaleProductLookupFilterService extends ProductLookupFilterService<ProductForSale> {
  constructor() {
    super(inject(SaleProductLookupQuickSearchService))
  }
}
