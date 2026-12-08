import {PaginatedModel} from '../../../util/paginated-api/paginated.model'
import {ProductCore} from '../../../cross-tier/retail/product/product-core.model'

export interface ProductForPurchase extends ProductCore, PaginatedModel {
  orgProductId: string
  baseUnitId: string
  lastPurchasePrice?: number
}
