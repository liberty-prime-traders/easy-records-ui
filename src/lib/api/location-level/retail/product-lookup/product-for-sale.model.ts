import {ProductWithAvailability} from './product-with-availability.model'

export interface ProductForSale extends ProductWithAvailability {
  defaultSalePrice: number
}
