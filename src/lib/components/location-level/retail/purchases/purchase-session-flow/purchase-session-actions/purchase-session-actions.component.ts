import {Component, computed, inject, signal} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {
  PurchaseSessionSummaryService
} from '../../../../../../api/location-level/retail/purchase_session/purchase-session-summary.service'
import {
  PurchaseSessionService
} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {PurchaseSessionFormContext} from '../form-utils/purchase-session-form-context'
import {PurchaseSessionNavigator} from '../form-utils/purchase-session-navigator'

@Component({
  selector: 'esr-purchase-session-actions',
  imports: [
    ButtonDirective
  ],
  templateUrl: 'purchase-session-actions.component.html'
})
export class PurchaseSessionActionsComponent {
  private readonly purchaseSessionService = inject(PurchaseSessionService)
  private readonly purchaseSessionSummaryService = inject(PurchaseSessionSummaryService)
  private readonly navigator = inject(PurchaseSessionNavigator)
  private readonly purchaseSessionFormContext = inject(PurchaseSessionFormContext)

  readonly purchaseForm = this.purchaseSessionFormContext.purchaseForm
  readonly isEditingLines = this.purchaseSessionFormContext.isEditingLines
  readonly canSaveDraft = this.purchaseSessionFormContext.canSaveDraft
  readonly canCopyPurchase = this.purchaseSessionFormContext.canCopyPurchase
  readonly canDiscardUnsavedPurchase = this.purchaseSessionFormContext.canDiscardUnsavedSession

  private readonly discardConfirm = signal(false)

  readonly canPlaceOrder = computed(() => {
    const hasOrderedLines = this.purchaseSessionFormContext.purchaseLinesArray()
      .some(line => line.quantityOrdered > 0)
    return this.purchaseSessionFormContext.sessionStarted()
      && this.purchaseSessionFormContext.purchaseSession().uiOptions.canPlaceOrder
      && this.purchaseSessionFormContext.placeOrderBlockers().length === 0
      && hasOrderedLines
  })

  resetForm() {
    this.purchaseSessionFormContext.resetForm()
  }

  saveDraft() {
    this.purchaseSessionService.saveAsDraft({
      onSuccess: session => this.purchaseSessionFormContext.applyServerUpdate(session)
    })
  }

  placeOrder() {
    this.purchaseSessionService.placeOrder({
      onSuccess: () => this.navigator.closeForm()
    })
  }

  copyPurchase() {
    const purchaseId = this.purchaseSessionFormContext.purchaseId()
    if (purchaseId) {
      this.navigator.openForCopyOfPurchase(purchaseId)
    }
  }

  discardUnsavedPurchase() {
    const sessionId = this.purchaseSessionFormContext.purchaseSession().id
    if (!sessionId) return
    this.purchaseSessionSummaryService.abandonSession(String(sessionId), {
      onSuccess: () => this.navigator.closeForm()
    })
  }

  confirmDiscardUnsavedPurchase() {
    this.discardConfirm.set(false)
    this.discardUnsavedPurchase()
  }
}
