import {ProductCore} from '../../../cross-tier/retail/product/product-core.model'
import {PaginatedModel} from '../../../util/paginated-api/paginated.model'

export interface ProductQuantities {
  quantityOnHand: number
  quantityReserved: number
  quantityAvailable: number
  quantityAvailableBreakdown: string
  quantityOnHandBreakdown: string
}

export type ProductWithAvailability = ProductCore & PaginatedModel & ProductQuantities & {orgProductId: string}
