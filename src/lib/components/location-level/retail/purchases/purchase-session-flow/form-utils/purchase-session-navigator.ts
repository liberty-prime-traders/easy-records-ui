import {HttpErrorResponse} from '@angular/common/http'
import {inject, Injectable, signal} from '@angular/core'
import {EntityId} from '@ngrx/signals/entities'
import {MessageService} from 'primeng/api'
import {PurchaseSearchResult} from '../../../../../../api/location-level/retail/purchase/purchase-search-result.model'
import {PurchaseService} from '../../../../../../api/location-level/retail/purchase/purchase.service'
import {defaultPurchaseSession} from '../../../../../../api/location-level/retail/purchase_session/purchase-session-default.value'
import {PurchaseSession} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.model'
import {PurchaseSessionSummaryService} from '../../../../../../api/location-level/retail/purchase_session/purchase-session-summary.service'
import {PurchaseSessionService} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {parseError} from '../../../../../../utils/errors'
import {PurchaseFormContext} from '../../purchase-form/form-utils/purchase-form-context'
import {PurchasesFilterState} from '../../purchases-filter/purchases-filter.state'
import {PurchaseSessionFormContext} from './purchase-session-form-context'
import {PurchaseSessionFormMode} from './purchase-session-form-mode.enum'

@Injectable()
export class PurchaseSessionNavigator {

  private readonly sessionFormContext = inject(PurchaseSessionFormContext)
  private readonly confirmedPurchaseFormContext = inject(PurchaseFormContext)
  private readonly purchaseSessionService = inject(PurchaseSessionService)
  private readonly purchaseSessionSummaryService = inject(PurchaseSessionSummaryService)
  private readonly purchaseService = inject(PurchaseService)
  private readonly filterState = inject(PurchasesFilterState)
  private readonly messageService = inject(MessageService)

  private readonly _mode = signal<PurchaseSessionFormMode>(PurchaseSessionFormMode.FORM)
  private readonly _formOpenedFromPicker = signal(false)

  readonly mode = this._mode.asReadonly()

  openForNewPurchase() {
    this._formOpenedFromPicker.set(false)
    this.sessionFormContext.loadSession(defaultPurchaseSession())
    this._mode.set(PurchaseSessionFormMode.FORM)
    this.purchaseSessionSummaryService.getMySessions({
      onSuccess: () => {
        if (this.purchaseSessionSummaryService.selectCount() > 0) {
          this._mode.set(PurchaseSessionFormMode.PICKER)
        }
      },
      onFail: error => this.reportFailure(error, 'Could not load your unsaved purchases')
    })
  }

  openForEditPurchase(purchaseId: EntityId) {
    this.purchaseSessionService.startNewSession({purchaseId}, {
      onSuccess: session => {
        this._formOpenedFromPicker.set(false)
        this.enterFormWithSession(session)
      },
      onFail: error => this.reportFailure(error, 'Could not open the purchase')
    })
  }

  openConfirmedPurchase(purchase: PurchaseSearchResult) {
    this._formOpenedFromPicker.set(false)
    this.purchaseService.applyResponse(purchase)
    this.confirmedPurchaseFormContext.initializeForm(purchase)
    this._mode.set(PurchaseSessionFormMode.FORM)
  }

  openForCopyOfPurchase(sourcePurchaseId: EntityId) {
    this.purchaseSessionService.startNewSession({copyFromPurchaseId: sourcePurchaseId}, {
      onSuccess: session => {
        this._formOpenedFromPicker.set(false)
        this.enterFormWithSession(session)
      },
      onFail: error => this.reportFailure(error, 'Could not copy the purchase')
    })
  }

  resumeOpenSession(sessionId: string) {
    this.purchaseSessionService.acquireSession(sessionId, {
      onSuccess: session => {
        this._formOpenedFromPicker.set(true)
        this.enterFormWithSession(session)
      },
      onFail: error => this.reportFailure(error, 'Could not resume the purchase')
    })
  }

  proceedToNewSession() {
    this.sessionFormContext.loadSession(defaultPurchaseSession())
    this._formOpenedFromPicker.set(true)
    this._mode.set(PurchaseSessionFormMode.FORM)
  }

  backFromForm() {
    if (this._formOpenedFromPicker() && this.purchaseSessionSummaryService.selectCount() > 0) {
      this.purchaseSessionSummaryService.refetch()
      this._mode.set(PurchaseSessionFormMode.PICKER)
    } else {
      this.closeForm()
    }
  }

  discardSession(sessionId: string) {
    this.purchaseSessionSummaryService.abandonSession(sessionId, {
      onFail: error => this.reportFailure(error, 'Could not discard the unsaved purchase')
    })
  }

  closeForm() {
    this.sessionFormContext.hideForm()
    this.confirmedPurchaseFormContext.hideForm()
    this.purchaseSessionService.markPurchaseResultsFresh()
    this.filterState.refreshResults()
    this._mode.set(PurchaseSessionFormMode.FORM)
  }

  private enterFormWithSession(session: PurchaseSession) {
    this.sessionFormContext.loadSession(session)
    this._mode.set(PurchaseSessionFormMode.FORM)
  }

  private reportFailure(error: HttpErrorResponse, summary: string) {
    this.messageService.add({
      severity: 'error',
      summary,
      detail: parseError(error).join(' ')
    })
  }
}
