import {Directive} from '@angular/core'
import {
  AvailableProductLookupQuickSearchService
} from '../../../../api/location-level/retail/product-lookup/available-product-lookup-quick-search.service'
import {
  AvailableProductLookupStore
} from '../../../../api/location-level/retail/product-lookup/available-product-lookup.store'
import {
  PurchaseProductLookupQuickSearchService
} from '../../../../api/location-level/retail/product-lookup/purchase-product-lookup-quick-search.service'
import {
  PurchaseProductLookupStore
} from '../../../../api/location-level/retail/product-lookup/purchase-product-lookup.store'
import {
  SaleProductLookupQuickSearchService
} from '../../../../api/location-level/retail/product-lookup/sale-product-lookup-quick-search.service'
import {SaleProductLookupStore} from '../../../../api/location-level/retail/product-lookup/sale-product-lookup.store'
import {PaginatedBaseService} from '../../../../api/util/paginated-api/paginated-base.service'
import {AvailableProductLookupFilterService} from './available-product-lookup/available-product-lookup-filter.service'
import {AvailableProductOptionComponent} from './available-product-lookup/available-product-option.component'
import {LocationProductLookupComponent} from './location-product-lookup.component'
import {ProductLookupFilterService} from './product-lookup-filter.service'
import {
  ScannedBarcodeRegistrationComponent
} from './scanned-barcode-registration/scanned-barcode-registration.component'
import {PurchaseProductLookupFilterService} from './purchase-product-lookup/purchase-product-lookup-filter.service'
import {SaleProductLookupFilterService} from './sale-product-lookup/sale-product-lookup-filter.service'
import {SaleProductOptionComponent} from './sale-product-lookup/sale-product-option.component'

// Provided per lookup element so a nested lookup searches afresh; the selectors never match a bound [kind]
@Directive({
  selector: 'esr-location-product-lookup[kind=sale]',
  providers: [
    SaleProductLookupQuickSearchService,
    SaleProductLookupStore,
    SaleProductLookupFilterService,
    {provide: PaginatedBaseService, useExisting: SaleProductLookupQuickSearchService},
    {provide: ProductLookupFilterService, useExisting: SaleProductLookupFilterService}
  ]
})
export class SaleProductLookupProvidersDirective {
}

@Directive({
  selector: 'esr-location-product-lookup[kind=purchase]',
  providers: [
    PurchaseProductLookupQuickSearchService,
    PurchaseProductLookupStore,
    PurchaseProductLookupFilterService,
    {provide: PaginatedBaseService, useExisting: PurchaseProductLookupQuickSearchService},
    {provide: ProductLookupFilterService, useExisting: PurchaseProductLookupFilterService}
  ]
})
export class PurchaseProductLookupProvidersDirective {
}

@Directive({
  selector: 'esr-location-product-lookup[kind=available]',
  providers: [
    AvailableProductLookupQuickSearchService,
    AvailableProductLookupStore,
    AvailableProductLookupFilterService,
    {provide: PaginatedBaseService, useExisting: AvailableProductLookupQuickSearchService},
    {provide: ProductLookupFilterService, useExisting: AvailableProductLookupFilterService}
  ]
})
export class AvailableProductLookupProvidersDirective {
}

export const LOCATION_PRODUCT_LOOKUP = [
  LocationProductLookupComponent,
  SaleProductLookupProvidersDirective,
  PurchaseProductLookupProvidersDirective,
  AvailableProductLookupProvidersDirective,
  SaleProductOptionComponent,
  AvailableProductOptionComponent,
  ScannedBarcodeRegistrationComponent
] as const
