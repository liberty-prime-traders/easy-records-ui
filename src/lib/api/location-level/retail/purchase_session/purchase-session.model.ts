import {EntityId} from '@ngrx/signals/entities'
import {BaseModel} from '../../../util/base-api/base.model'
import {RefusedBarcode} from '../product-lookup/refused-barcode.model'
import {PurchaseStatus} from '../purchase/purchase-status.enum'
import {SessionIdentity} from '../sale_session/sale-session.model'

export interface PurchaseSessionHeader {
  supplierId: EntityId
  supplierName: string | null
  notes: string | null
  dateOrdered: string | null
  orderedById: EntityId | null
  orderedBy: string | null
}

export interface PurchaseSessionLine {
  identity: SessionIdentity
  locationProductId: EntityId
  productLabel: string
  productPrintLabel: string
  productActive: boolean
  referenceNumber: string | null
  baseUnitId: EntityId
  unitId: EntityId
  storageUnitsPerUserProvidedUnit: number
  userProvidedQuantityOrdered: number
  unitCost: number
  lineTotal: number
}

export interface PurchaseSessionUiOptions {
  canAddLines: boolean
  canEditLines: boolean
  canChangeSupplier: boolean
  canSaveDraft: boolean
  canPlaceOrder: boolean
  canCopyPurchase: boolean
  saveDraftBlockers: string[]
  placeOrderBlockers: string[]
  showActiveUserWarning: boolean
}

export interface PurchaseSession extends BaseModel {
  purchaseId: EntityId | null
  purchaseStatus: PurchaseStatus
  header: PurchaseSessionHeader
  createdBy: string
  lastUpdatedAt: string
  lastAccessedBy: string
  lastAccessedAt: string
  orderedTotal: number
  lines: PurchaseSessionLine[]
  uiOptions: PurchaseSessionUiOptions
  refusedBarcodes: RefusedBarcode[]
}

export interface PurchaseSessionSummary extends BaseModel {
  createdBy: string
  createdAt: string
  lastUpdatedAt: string
  lastAccessedBy: string
  lastAccessedAt: string
  supplierId: EntityId
  supplierName: string | null
  lineCount: number
  orderedTotal: number
}
