import {EntityId} from '@ngrx/signals/entities'
import {AdjustmentDirection, SessionIdentity} from './sale-session.model'

export interface SaleSessionStartRequest {
  contactId?: string,
  saleId?: EntityId
  copyFromSaleId?: EntityId
}

export interface SaleConsolidationRequest {
  saleIds: EntityId[]
}

export interface SaleSessionLineRequest {
  additions: SaleSessionLineAddRequest[]
  updates: SaleSessionLineUpdateRequest[]
  removals: SessionIdentity[]
  barcodesToAddOrIncrement?: string[]
  scanBatchId?: string
}

export interface SaleSessionLineAddRequest {
  locationProductId: EntityId,
  quantity: number,
  unitId?: EntityId
}

export interface SaleSessionLineUpdateRequest {
  identity: SessionIdentity,
  quantity: number,
  unitId: string,
  unitPriceOverride: number | null
}

export interface SaleSessionAdjustmentAddRequest {
  relatedSaleLineIdentity?: SessionIdentity,
  adjustmentReasonId: string,
  direction: AdjustmentDirection,
  percentage?: number,
  amount?: number,
  note?: string,
  approvedById?: string
}

export interface SaleSessionPaymentAddRequest {
  paymentMethodId: string,
  amount: number,
  reference?: string,
  paymentDate?: string
}

export interface SaleSessionPaymentRemoveRequest {
  identity: SessionIdentity,
  voidReason?: string
}

export interface SaleSessionHeaderUpdateRequest {
  contactId?: string,
  soldById?: string,
  dateSold?: string,
  notes?: string
}
