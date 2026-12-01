export interface SaleActivityBackfillLocationResult {
  locationId: string
  locationName: string
  saleCount: number
  salesWithoutAuditHistoryCount: number
  activityRowCount: number
}

export interface SaleActivityBackfillOutcome {
  locations: SaleActivityBackfillLocationResult[]
  failedLocationNames: string[]
}
