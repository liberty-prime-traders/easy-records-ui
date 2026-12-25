import {CurrencyPipe, DatePipe} from '@angular/common'
import {Component, computed, inject, signal} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {Message} from 'primeng/message'
import {TableModule} from 'primeng/table'
import {
  PurchaseSessionSummaryService
} from '../../../../../../api/location-level/retail/purchase_session/purchase-session-summary.service'
import {
  PurchaseSessionService
} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {NullSafePipe} from '../../../../../../utils/pipes/null-safe.pipe'
import {ErrorSummaryComponent} from '../../../../../reusable/error-summary/error-summary.component'
import {PurchaseSessionNavigator} from '../form-utils/purchase-session-navigator'

@Component({
  selector: 'esr-unsaved-purchases',
  templateUrl: 'unsaved-purchases.component.html',
  imports: [
    TableModule,
    DatePipe,
    NullSafePipe,
    ButtonDirective,
    CurrencyPipe,
    ErrorSummaryComponent,
    Message
  ]
})
export class UnsavedPurchasesComponent {
  private readonly purchaseSessionService = inject(PurchaseSessionService)
  private readonly purchaseSessionSummaryService = inject(PurchaseSessionSummaryService)
  private readonly navigator = inject(PurchaseSessionNavigator)

  readonly failureMessages = this.purchaseSessionSummaryService.selectFailureMessages
  readonly myUnsavedPurchases = this.purchaseSessionSummaryService.selectAll

  readonly gridLoading = computed(() =>
    this.purchaseSessionSummaryService.selectLoading() || this.purchaseSessionService.selectLoading()
  )

  readonly discardConfirmId = signal<string | null>(null)

  resumeSession(sessionId: string) {
    this.navigator.resumeOpenSession(sessionId)
  }

  setDiscardConfirmId(sessionId: string) {
    this.discardConfirmId.set(sessionId)
  }

  clearDiscardConfirmation() {
    this.discardConfirmId.set(null)
  }

  confirmDiscardSession(sessionId: string) {
    this.clearDiscardConfirmation()
    this.navigator.discardSession(sessionId)
  }

  proceedToNewSession() {
    this.navigator.proceedToNewSession()
  }

  exit() {
    this.navigator.closeForm()
  }
}
