import {computed, inject, Injectable, signal} from '@angular/core'
import {ProcessingStatus} from '../../../../utils/types/processing-status.enum'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {BaseService} from '../../../util/base-api/base.service'
import {
  PurchaseSessionHeaderUpdateRequest,
  PurchaseSessionLineRequest,
  PurchaseSessionStartRequest
} from './purchase-session-requests.model'
import {PurchaseSession} from './purchase-session.model'
import {PurchaseSessionStore} from './purchase-session.store'
import {PurchaseSessionSummaryService} from './purchase-session-summary.service'

interface SessionSideEffects {
  // Set liberally: what a call changes is decided server-side, and the grid reloads only once the form closes
  markPurchaseResultsStale?: boolean
  // The session is resolved (saved or ordered) and should no longer show in "my unsaved purchases".
  removeFromUnsavedSessions?: boolean
  // A new session was started that the "my unsaved purchases" list doesn't know about yet.
  refetchUnsavedSessions?: boolean
}

@Injectable({providedIn: 'root'})
export class PurchaseSessionService extends BaseService<
  PurchaseSession,
  PurchaseSessionStartRequest | PurchaseSessionHeaderUpdateRequest | PurchaseSessionLineRequest
> {

  private readonly purchaseSessionSummaryService = inject(PurchaseSessionSummaryService)
  readonly currentSessionId = computed(() => this.selectFirst()?.id)

  private readonly _purchaseResultsStale = signal(false)
  readonly purchaseResultsStale = this._purchaseResultsStale.asReadonly()

  constructor(protected override readonly store: PurchaseSessionStore) {
    super(store)
  }

  override prepareResponse(response: PurchaseSession) {
    return [response]
  }

  startNewSession(newSessionRequest: PurchaseSessionStartRequest, callbacks?: ApiCallbacks<PurchaseSession>) {
    this.resetStoreAndClearCache()
    return this.postRequest({
      body: newSessionRequest,
      callbacks: this.getSessionCallback({refetchUnsavedSessions: true}, callbacks)
    })
  }

  acquireSession(sessionId: string, callbacks?: ApiCallbacks<PurchaseSession>) {
    this.resetStoreAndClearCache()
    return this.refetchRequest({id: sessionId, callbacks})
  }

  updateHeader(headerUpdateRequest: PurchaseSessionHeaderUpdateRequest, callbacks?: ApiCallbacks<PurchaseSession>) {
    return this.putRequest({
      id: this.currentSessionId(),
      config: {urlSuffix: 'header'},
      body: headerUpdateRequest,
      callbacks: this.getSessionCallback({markPurchaseResultsStale: true}, callbacks)
    })
  }

  updatePurchaseLines(lineRequest: PurchaseSessionLineRequest, callbacks?: ApiCallbacks<PurchaseSession>) {
    return this.putRequest({
      id: this.currentSessionId(),
      config: {urlSuffix: 'lines'},
      body: lineRequest,
      callbacks: this.getSessionCallback({markPurchaseResultsStale: true}, callbacks)
    })
  }

  saveAsDraft(callbacks?: ApiCallbacks<PurchaseSession>) {
    return this.postRequest({
      id: this.currentSessionId(),
      config: {urlSuffix: 'draft'},
      callbacks: this.getSessionCallback({removeFromUnsavedSessions: true, markPurchaseResultsStale: true}, callbacks)
    })
  }

  placeOrder(callbacks?: ApiCallbacks<PurchaseSession>) {
    return this.postRequest({
      id: this.currentSessionId(),
      config: {urlSuffix: 'order'},
      callbacks: this.getSessionCallback({removeFromUnsavedSessions: true, markPurchaseResultsStale: true}, callbacks)
    })
  }

  markPurchaseResultsFresh() {
    this._purchaseResultsStale.set(false)
  }

  override finishDeletingWithSuccess() {
    this.setProcessingStatus(ProcessingStatus.SUCCESS)
  }

  private readonly getSessionCallback = (sideEffects: SessionSideEffects, callbacks?: ApiCallbacks<PurchaseSession>) =>
    this.applyInternalCallBacks({
      onSuccess: (result: PurchaseSession) => {
        if (sideEffects.markPurchaseResultsStale) {
          this._purchaseResultsStale.set(true)
        }
        if (sideEffects.removeFromUnsavedSessions) {
          this.purchaseSessionSummaryService.removeEntities([result.id])
        }
        if (sideEffects.refetchUnsavedSessions) {
          this.purchaseSessionSummaryService.refetch()
        }
      }
    }, callbacks)
}
