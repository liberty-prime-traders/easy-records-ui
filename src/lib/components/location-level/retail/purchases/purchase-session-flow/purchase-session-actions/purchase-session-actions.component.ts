import {Component, computed, effect, inject, signal, untracked} from '@angular/core'
import {MessageService} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {
  PurchaseSessionSummaryService
} from '../../../../../../api/location-level/retail/purchase_session/purchase-session-summary.service'
import {parseError} from '../../../../../../utils/errors'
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
  private readonly purchaseSessionSummaryService = inject(PurchaseSessionSummaryService)
  private readonly navigator = inject(PurchaseSessionNavigator)
  private readonly purchaseSessionFormContext = inject(PurchaseSessionFormContext)
  private readonly messageService = inject(MessageService)

  readonly purchaseForm = this.purchaseSessionFormContext.purchaseForm
  readonly isEditingLines = this.purchaseSessionFormContext.isEditingLines
  readonly hasPendingMutations = this.purchaseSessionFormContext.hasPendingMutations
  readonly canSaveDraft = this.purchaseSessionFormContext.canSaveDraft
  readonly canCopyPurchase = this.purchaseSessionFormContext.canCopyPurchase
  readonly canDiscardUnsavedPurchase = this.purchaseSessionFormContext.canDiscardUnsavedSession

  readonly discardConfirm = signal(false)
  readonly actionInFlight = signal(false)
  private readonly resetDiscardOnSessionChange = effect(() => {
    this.purchaseSessionFormContext.purchaseSession().id
    untracked(() => this.discardConfirm.set(false))
  })

  readonly canPlaceOrder = computed(() => {
    const hasOrderedLines = this.purchaseSessionFormContext.purchaseLinesArray()
      .some(line => line.quantityOrdered > 0)
    return this.purchaseSessionFormContext.sessionStarted()
      && this.purchaseSessionFormContext.purchaseSession().uiOptions.canPlaceOrder
      && this.purchaseSessionFormContext.placeOrderBlockers().length === 0
      && hasOrderedLines
  })

  readonly actionsBlocked = computed(() => this.hasPendingMutations() || this.actionInFlight())

  resetForm() {
    this.purchaseSessionFormContext.resetForm()
  }

  saveDraft() {
    if (this.actionsBlocked()) return
    this.purchaseSessionFormContext.saveDraft()
  }

  placeOrder() {
    if (this.actionsBlocked()) return
    this.purchaseSessionFormContext.placeOrder({
      onSuccess: () => this.navigator.closeForm()
    })
  }

  copyPurchase() {
    if (this.actionsBlocked()) return
    const purchaseId = this.purchaseSessionFormContext.purchaseId()
    if (purchaseId) {
      this.navigator.openForCopyOfPurchase(purchaseId)
    }
  }

  discardUnsavedPurchase() {
    if (this.actionsBlocked()) return
    const sessionId = this.purchaseSessionFormContext.purchaseSession().id
    if (!sessionId) return
    this.actionInFlight.set(true)
    this.purchaseSessionSummaryService.abandonSession(String(sessionId), {
      onSuccess: () => {
        this.actionInFlight.set(false)
        this.discardConfirm.set(false)
        this.navigator.closeForm()
      },
      onFail: error => {
        this.actionInFlight.set(false)
        this.messageService.add({
          severity: 'error',
          summary: 'Could not discard the unsaved purchase',
          detail: parseError(error).join(' ')
        })
      }
    })
  }

  confirmDiscardUnsavedPurchase() {
    this.discardUnsavedPurchase()
  }
}
