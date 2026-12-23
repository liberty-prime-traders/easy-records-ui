import {BaseModel} from '../../../util/base-api/base.model'
import {StockCountStatus} from './stock-count-status.enum'
import {StockCountType} from './stock-count-type.enum'
import {StockCountUncountedDecision} from './stock-count-uncounted-decision.enum'

export interface StockCountLine {
  id: string
  locationProductId: string
  expectedStorageQuantity: number | null
  userProvidedQuantity: number | null
  unitId: string | null
  storageUnitsPerUserProvidedUnit: number | null
  storageCountedQuantity: number | null
  reasons: StockCountLineReason[]
  decision: StockCountUncountedDecision | null
  fifoUnitCost?: number | null
  fifoValueChange?: number | null
}

export interface StockCountLineReason {
  id: string
  stockMovementReasonId: string
  userProvidedQuantity: number
  unitId: string
  storageUnitsPerUserProvidedUnit: number
  storageQuantity: number
  surplusCost: number | null
}

export interface StockCount extends BaseModel {
  referenceNumber?: string
  status: StockCountStatus
  countDate: string
  blind: boolean
  countType: StockCountType | null
  startedOn: string | null
  startedBy: string | null
  reviewedOn: string | null
  closedOn: string | null
  lineCount: number
  countedLineCount: number
  uncountedZeroStockLineCount: number
  uncountedHasStockLineCount: number
  varianceStorageQuantity: number | null
  varianceLineCount: number | null
  lines: StockCountLine[]
}

export interface StockCountCreateRequest {
  countDate: string
  blind: boolean
}

export interface StockCountLineUpdateRequest {
  userProvidedQuantity: number | null
  unitId: string | null
  storageUnitsPerUserProvidedUnit: number | null
  storageCountedQuantity: number | null
}

export interface StockCountApprovalRequest {
  countType: StockCountType
}

export interface StockCountReviewDecision {
  decision: StockCountUncountedDecision
}

export interface StockCountReasonSplitRequest {
  stockMovementReasonId: string
  userProvidedQuantity: number
  unitId: string
  storageUnitsPerUserProvidedUnit: number
  storageQuantity: number
}

export interface StockCountSurplusCostRequest {
  unitCost: number
  unitId: string
  storageUnitsPerUserProvidedUnit: number
}
