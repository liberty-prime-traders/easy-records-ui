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
import {PurchasesFilterState} from '../../purchases-filter/purchases-filter.state'
import {PurchaseFlowModeService} from '../../purchase-flow-mode.service'
import {PurchaseFormContext} from './purchase-form-context'
import {PurchaseFormMode} from './purchase-form-mode.enum'

@Injectable()
export class PurchaseFormNavigator {

  private readonly formContext = inject(PurchaseFormContext)
  private readonly purchaseFlowModeService = inject(PurchaseFlowModeService)
  private readonly purchaseSessionService = inject(PurchaseSessionService)
  private readonly purchaseSessionSummaryService = inject(PurchaseSessionSummaryService)
  private readonly purchaseService = inject(PurchaseService)
  private readonly filterState = inject(PurchasesFilterState)
  private readonly messageService = inject(MessageService)

  private readonly _mode = signal<PurchaseFormMode>(PurchaseFormMode.FORM)
  private readonly _formOpenedFromPicker = signal(false)

  readonly mode = this._mode.asReadonly()

  openForNewPurchase() {
    this._formOpenedFromPicker.set(false)
    if (!this.purchaseFlowModeService.isSessionFlow()) {
      this.formContext.startLegacyPurchase()
      this._mode.set(PurchaseFormMode.FORM)
      return
    }
    this.formContext.loadSession(defaultPurchaseSession())
    this._mode.set(PurchaseFormMode.FORM)
    this.purchaseSessionSummaryService.getMySessions({
      onSuccess: () => {
        if (this.purchaseSessionSummaryService.selectCount() > 0) {
          this._mode.set(PurchaseFormMode.PICKER)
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
      onFail: error => this.reportFailure(error, 'Could not open purchase session')
    })
  }

  openSavedPurchase(purchase: PurchaseSearchResult) {
    this._formOpenedFromPicker.set(false)
    this.purchaseService.applyResponse(purchase)
    this.formContext.loadLegacyPurchase(purchase)
    this._mode.set(PurchaseFormMode.FORM)
  }

  openForCopyOfPurchase(sourcePurchaseId: EntityId) {
    if (!this.purchaseFlowModeService.isSessionFlow()) return
    this.purchaseSessionService.startNewSession({copyFromPurchaseId: sourcePurchaseId}, {
      onSuccess: session => {
        this._formOpenedFromPicker.set(false)
        this.enterFormWithSession(session)
      },
      onFail: error => this.reportFailure(error, 'Could not copy purchase')
    })
  }

  resumeOpenSession(sessionId: string) {
    this.purchaseSessionService.acquireSession(sessionId, {
      onSuccess: session => {
        this._formOpenedFromPicker.set(true)
        this.enterFormWithSession(session)
      },
      onFail: error => this.reportFailure(error, 'Could not resume purchase session')
    })
  }

  proceedToNewSession() {
    this.formContext.loadSession(defaultPurchaseSession())
    this._formOpenedFromPicker.set(true)
    this._mode.set(PurchaseFormMode.FORM)
  }

  backFromForm() {
    if (this._formOpenedFromPicker() && this.purchaseSessionSummaryService.selectCount() > 0) {
      this.purchaseSessionSummaryService.refetch()
      this._mode.set(PurchaseFormMode.PICKER)
    } else {
      this.closeForm()
    }
  }

  discardSession(sessionId: string) {
    this.purchaseSessionSummaryService.abandonSession(sessionId, {
      onFail: error => this.reportFailure(error, 'Could not abandon purchase session')
    })
  }

  closeForm() {
    this.formContext.hideForm()
    this.purchaseSessionService.markPurchaseResultsFresh()
    this.filterState.refreshResults()
    this._mode.set(PurchaseFormMode.FORM)
  }

  private enterFormWithSession(session: PurchaseSession) {
    this.formContext.loadSession(session)
    this._mode.set(PurchaseFormMode.FORM)
  }

  private reportFailure(error: HttpErrorResponse, summary: string) {
    this.messageService.add({
      severity: 'error',
      summary,
      detail: parseError(error).join(' ')
    })
  }
}
