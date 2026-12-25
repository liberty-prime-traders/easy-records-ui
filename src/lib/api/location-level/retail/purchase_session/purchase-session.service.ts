import {computed, inject, Injectable} from '@angular/core'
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

  updateHeader(
    headerUpdateRequest: PurchaseSessionHeaderUpdateRequest,
    callbacks?: ApiCallbacks<PurchaseSession>,
    sessionId = this.currentSessionId()
  ) {
    return this.putRequest({
      id: sessionId,
      config: {urlSuffix: 'header'},
      body: headerUpdateRequest,
      callbacks: this.getSessionCallback({}, callbacks)
    })
  }

  updatePurchaseLines(
    lineRequest: PurchaseSessionLineRequest,
    callbacks?: ApiCallbacks<PurchaseSession>,
    sessionId = this.currentSessionId()
  ) {
    return this.putRequest({
      id: sessionId,
      config: {urlSuffix: 'lines'},
      body: lineRequest,
      callbacks: this.getSessionCallback({}, callbacks)
    })
  }

  saveAsDraft(callbacks?: ApiCallbacks<PurchaseSession>, sessionId = this.currentSessionId()) {
    return this.postRequest({
      id: sessionId,
      config: {urlSuffix: 'draft'},
      callbacks: this.getSessionCallback({removeFromUnsavedSessions: true}, callbacks)
    })
  }

  placeOrder(callbacks?: ApiCallbacks<PurchaseSession>, sessionId = this.currentSessionId()) {
    return this.postRequest({
      id: sessionId,
      config: {urlSuffix: 'order'},
      callbacks: this.getSessionCallback({removeFromUnsavedSessions: true}, callbacks)
    })
  }

  override finishDeletingWithSuccess() {
    this.setProcessingStatus(ProcessingStatus.SUCCESS)
  }

  private readonly getSessionCallback = (sideEffects: SessionSideEffects, callbacks?: ApiCallbacks<PurchaseSession>) =>
    this.applyInternalCallBacks({
      onSuccess: (result: PurchaseSession) => {
        if (sideEffects.removeFromUnsavedSessions) {
          this.purchaseSessionSummaryService.removeEntities([result.id])
        }
        if (sideEffects.refetchUnsavedSessions) {
          this.purchaseSessionSummaryService.refetch()
        }
      }
    }, callbacks)
}
