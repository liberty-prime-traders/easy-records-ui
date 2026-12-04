import {BaseModel} from '../../../util/base-api/base.model'

export interface OpeningStockLine extends BaseModel {
  locationProductId: string
  quantity: number
  quantityUnitId?: string
  unitCost: number
  breakdown?: string
  totalCost?: number
  productLabel?: string
  declaredBy?: string
  declaredAt?: string
}

export interface OpeningStockBulkLine {
  locationProductReferenceNumber: string
  quantity: number
  unitCode: string
  unitCost: number
  defaultSalePrice: number
}
