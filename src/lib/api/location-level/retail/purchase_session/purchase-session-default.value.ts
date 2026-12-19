import {PurchaseStatus} from '../purchase/purchase-status.enum'
import {PurchaseSession, PurchaseSessionUiOptions} from './purchase-session.model'

const defaultUiOptions = (): PurchaseSessionUiOptions => ({
  canAddLines: false,
  canEditLines: false,
  canChangeSupplier: true,
  canSaveDraft: false,
  canPlaceOrder: false,
  canCopyPurchase: false,
  saveDraftBlockers: [],
  placeOrderBlockers: [],
  showActiveUserWarning: false
})

export const defaultPurchaseSession = (): PurchaseSession => ({
  ids: [],
  entityMap: {},
  id: '',
  purchaseId: null,
  purchaseStatus: PurchaseStatus.DRAFT,
  header: {
    supplierId: '',
    supplierName: null,
    notes: null,
    dateOrdered: null,
    orderedById: null,
    orderedBy: null
  },
  createdBy: '',
  lastUpdatedAt: '',
  lastAccessedBy: '',
  lastAccessedAt: '',
  orderedTotal: 0,
  lines: [],
  uiOptions: defaultUiOptions(),
  refusedBarcodes: []
})
