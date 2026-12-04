export interface ReconciledTransferLine {
  dispatchLineReferenceNumber: string
  productLabel: string
  quantity?: number
  unitId: string
  baseUnitId: string
  conversionFactor: number
  unitCost?: number
  confirmed: boolean
  totalCost: number
  quantityAvailable?: number
  storageBreakdownText?: string
}
