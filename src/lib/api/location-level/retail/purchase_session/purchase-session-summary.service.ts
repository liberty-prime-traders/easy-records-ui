import {HttpParams} from '@angular/common/http'
import {Injectable} from '@angular/core'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {BaseService} from '../../../util/base-api/base.service'
import {PurchaseSessionSummary} from './purchase-session.model'
import {PurchaseSessionSummaryStore} from './purchase-session-summary.store'

@Injectable({providedIn: 'root'})
export class PurchaseSessionSummaryService extends BaseService<PurchaseSessionSummary> {

  constructor(protected override readonly store: PurchaseSessionSummaryStore) {
    super(store)
  }

  override getHttpParams(): HttpParams {
    return new HttpParams().set('mineOnly', true)
  }

  getMySessions(callbacks?: ApiCallbacks<PurchaseSessionSummary>) {
    return this.refetchRequest({callbacks})
  }

  abandonSession(sessionId: string, callbacks?: ApiCallbacks<PurchaseSessionSummary>) {
    return this.deleteRequest({id: sessionId, callbacks})
  }
}
