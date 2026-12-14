import {ProductDetail} from '../../../cross-tier/retail/product/product-detail.model'

export interface LocationProduct extends ProductDetail {
  orgProductId: string
  baseUnitId: string
  defaultSalePrice?: number
  lastPurchasePrice?: number
  minStockLevel?: number
  lastSyncedAt?: number
  stockBalance?: number
  stockBalanceBreakdown?: string
  openingStockBreakdown?: string
  openingStockId?: string
  openingStockTotalCost?: number
}
