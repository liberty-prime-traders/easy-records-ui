export interface OpeningStockRevisionRequest {
  openingStockId: string
  quantity: number
  quantityUnitId: string
  unitCost: number
  reason: string
}
