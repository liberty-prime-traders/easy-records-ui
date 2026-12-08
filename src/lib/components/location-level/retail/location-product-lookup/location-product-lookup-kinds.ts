import {ProductForPurchase} from '../../../../api/location-level/retail/product-lookup/product-for-purchase.model'
import {ProductForSale} from '../../../../api/location-level/retail/product-lookup/product-for-sale.model'
import {ProductWithAvailability} from '../../../../api/location-level/retail/product-lookup/product-with-availability.model'

export interface LocationProductLookupKinds {
  sale: ProductForSale
  purchase: ProductForPurchase
  available: ProductWithAvailability
}

export type LocationProductLookupKind = keyof LocationProductLookupKinds
