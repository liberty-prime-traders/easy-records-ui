export interface OpeningStockRevisionRequest {
  openingStockId: string
  quantity: number
  quantityUnitId: string
  unitCost: number
  costUnitId: string
  reason: string
}
