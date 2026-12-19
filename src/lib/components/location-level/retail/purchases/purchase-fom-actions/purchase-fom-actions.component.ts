import {Component, computed, inject} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {
  PurchaseSessionSummaryService
} from '../../../../../api/location-level/retail/purchase_session/purchase-session-summary.service'
import {PurchaseSessionService} from '../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {PurchaseFormContext} from '../purchase-form/form-utils/purchase-form-context'
import {PurchaseFormNavigator} from '../purchase-form/form-utils/purchase-form-navigator'

@Component({
  selector: 'esr-purchase-form-actions',
  imports: [
    ButtonDirective
  ],
  templateUrl: 'purchase-fom-actions.component.html'
})
export class PurchaseFormActionsComponent {
  private readonly purchaseSessionService = inject(PurchaseSessionService)
  private readonly purchaseSessionSummaryService = inject(PurchaseSessionSummaryService)
  private readonly navigator = inject(PurchaseFormNavigator)
  readonly purchaseFormContext = inject(PurchaseFormContext)

  readonly purchaseForm = this.purchaseFormContext.purchaseForm
  readonly isEditingLines = this.purchaseFormContext.isEditingLines
  readonly showDraftActions = computed(() =>
    this.purchaseFormContext.isSessionMode() && this.purchaseFormContext.isDraftOrNew()
  )
  readonly canCopyPurchase = this.purchaseFormContext.canCopyPurchase
  readonly canDiscardUnsavedSession = this.purchaseFormContext.canDiscardUnsavedSession

  readonly canSaveDraft = computed(() =>
    this.purchaseFormContext.isSessionMode()
      && this.purchaseFormContext.sessionStarted()
      && this.purchaseFormContext.purchaseSession().uiOptions.canSaveDraft
      && this.purchaseFormContext.saveDraftBlockers().length === 0
  )

  readonly canPlaceOrder = computed(() =>
    this.purchaseFormContext.isSessionMode()
      && this.purchaseFormContext.sessionStarted()
      && this.purchaseFormContext.purchaseSession().uiOptions.canPlaceOrder
      && this.purchaseFormContext.placeOrderBlockers().length === 0
      && this.purchaseFormContext.purchaseLinesArray().some(line => line.quantityNetOrdered > 0)
  )

  resetForm() {
    this.purchaseFormContext.resetForm()
  }

  saveDraft() {
    this.purchaseSessionService.saveAsDraft({
      onSuccess: session => this.purchaseFormContext.loadSession(session)
    })
  }

  placeOrder() {
    this.purchaseSessionService.placeOrder({
      onSuccess: session => this.purchaseFormContext.loadSession(session)
    })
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
