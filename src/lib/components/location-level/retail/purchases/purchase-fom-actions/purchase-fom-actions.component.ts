import {Component, computed, inject} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {Purchase} from '../../../../../api/location-level/retail/purchase/purchase.model'
import {PurchaseService} from '../../../../../api/location-level/retail/purchase/purchase.service'
import {
  PurchaseSessionSummaryService
} from '../../../../../api/location-level/retail/purchase_session/purchase-session-summary.service'
import {PurchaseSessionService} from '../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {PurchaseFormContext} from '../purchase-form/form-utils/purchase-form-context'
import {PurchaseFormNavigator} from '../purchase-form/form-utils/purchase-form-navigator'
import {PurchasesFilterState} from '../purchases-filter/purchases-filter.state'

@Component({
  selector: 'esr-purchase-form-actions',
  imports: [
    ButtonDirective
  ],
  templateUrl: 'purchase-fom-actions.component.html'
})
export class PurchaseFormActionsComponent {
  private readonly purchaseService = inject(PurchaseService)
  private readonly purchaseSessionService = inject(PurchaseSessionService)
  private readonly purchaseSessionSummaryService = inject(PurchaseSessionSummaryService)
  private readonly filterState = inject(PurchasesFilterState)
  private readonly navigator = inject(PurchaseFormNavigator)
  readonly purchaseFormContext = inject(PurchaseFormContext)

  readonly purchaseForm = this.purchaseFormContext.purchaseForm
  readonly isEditingLines = this.purchaseFormContext.isEditingLines
  readonly showDraftActions = this.purchaseFormContext.isDraftOrNew
  readonly canCopyPurchase = this.purchaseFormContext.canCopyPurchase
  readonly canDiscardUnsavedSession = this.purchaseFormContext.canDiscardUnsavedSession

  readonly canSaveDraft = computed(() =>
    this.purchaseFormContext.isSessionMode()
      ? this.purchaseFormContext.sessionStarted()
        && this.purchaseFormContext.purchaseSession().uiOptions.canSaveDraft
        && this.purchaseFormContext.saveDraftBlockers().length === 0
      : true
  )

  readonly canPlaceOrder = computed(() => {
    const hasOrderedLines = this.purchaseFormContext.purchaseLinesArray()
      .some(line => line.quantityNetOrdered > 0)
    if (!this.purchaseFormContext.isSessionMode()) return hasOrderedLines
    return this.purchaseFormContext.sessionStarted()
      && this.purchaseFormContext.purchaseSession().uiOptions.canPlaceOrder
      && this.purchaseFormContext.placeOrderBlockers().length === 0
      && hasOrderedLines
  })

  private readonly onSuccessfulLegacySave = (saved: Purchase) => {
    this.purchaseFormContext.initializeForm(saved)
    this.filterState.refreshResults()
  }

  resetForm() {
    this.purchaseFormContext.resetForm()
  }

  saveDraft() {
    if (this.purchaseFormContext.isSessionMode()) {
      this.purchaseSessionService.saveAsDraft({
        onSuccess: session => this.purchaseFormContext.loadSession(session)
      })
      return
    }
    const payload = this.purchaseFormContext.getSavableFormValue()
    if (payload.id) {
      this.purchaseService.updateDraft(payload, {onSuccess: this.onSuccessfulLegacySave})
    } else {
      this.purchaseService.createDraft(payload, {onSuccess: this.onSuccessfulLegacySave})
    }
  }

  placeOrder() {
    if (this.purchaseFormContext.isSessionMode()) {
      this.purchaseSessionService.placeOrder({
        onSuccess: session => this.purchaseFormContext.loadSession(session)
      })
      return
    }
    const payload = this.purchaseFormContext.getSavableFormValue()
    if (payload.id) {
      this.purchaseService.convertDraftToOrder(payload, {onSuccess: this.onSuccessfulLegacySave})
    } else {
      this.purchaseService.createOrder(payload, {onSuccess: this.onSuccessfulLegacySave})
    }
  }

  copyPurchase() {
    const purchaseId = this.purchaseFormContext.purchaseId()
    if (purchaseId) {
      this.navigator.openForCopyOfPurchase(purchaseId)
    }
  }

  discardUnsavedSession() {
    const sessionId = this.purchaseFormContext.purchaseSession().id
    if (!sessionId) return
    this.purchaseSessionSummaryService.abandonSession(String(sessionId), {
      onSuccess: () => this.navigator.closeForm()
    })
  }
}
