import {EntityId} from '@ngrx/signals/entities'
import {SessionIdentity} from '../sale_session/sale-session.model'

export interface PurchaseSessionStartRequest {
  supplierId?: EntityId
  purchaseId?: EntityId
  copyFromPurchaseId?: EntityId
}

export interface PurchaseSessionHeaderUpdateRequest {
  supplierId?: EntityId
  notes?: string | null
  dateOrdered?: string | null
  orderedById?: EntityId | null
}

export interface PurchaseSessionLineAddRequest {
  locationProductId: EntityId
  userProvidedQuantityOrdered: number
  unitId?: EntityId
  unitCost?: number
}

export interface PurchaseSessionLineUpdateRequest {
  identity: SessionIdentity
  userProvidedQuantityOrdered: number
  unitId: EntityId
  unitCost: number
}

export interface PurchaseSessionLineRequest {
  additions: PurchaseSessionLineAddRequest[]
  updates: PurchaseSessionLineUpdateRequest[]
  removals: SessionIdentity[]
  barcodesToAddOrIncrement?: string[]
  scanBatchId?: string
}
