import {BaseModel} from '../../../util/base-api/base.model'

export enum PurchaseActivityAction {
  PURCHASE_STARTED = 'PURCHASE_STARTED',
  PURCHASE_OPENED = 'PURCHASE_OPENED',
  PURCHASE_COPIED = 'PURCHASE_COPIED',
  SESSION_ABANDONED = 'SESSION_ABANDONED',
  DRAFT_SAVED = 'DRAFT_SAVED',
  PURCHASE_ORDERED = 'PURCHASE_ORDERED',
  HEADER_UPDATED = 'HEADER_UPDATED',
  LINE_ADDED = 'LINE_ADDED',
  LINE_UPDATED = 'LINE_UPDATED',
  LINE_REMOVED = 'LINE_REMOVED'
}

export enum PurchaseActivityOutcome {
  SUCCEEDED = 'SUCCEEDED',
  FAILED = 'FAILED'
}

export interface PurchaseActivityEntry extends BaseModel {
  action: PurchaseActivityAction
  outcome: PurchaseActivityOutcome
  failureCode: string | null
  failureMessage: string | null
  details: Record<string, unknown> | null
  createdOn: string
  createdById: string
  createdByName: string
}
