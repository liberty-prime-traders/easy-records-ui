import {Injectable} from '@angular/core'
import {createBaseStore} from '../../../util/base-api/base.store'
import {PurchaseSessionSummary} from './purchase-session.model'

@Injectable({providedIn: 'root'})
export class PurchaseSessionSummaryStore extends createBaseStore<PurchaseSessionSummary>() {
  readonly basePath = 'purchase-sessions/unsaved'
}
