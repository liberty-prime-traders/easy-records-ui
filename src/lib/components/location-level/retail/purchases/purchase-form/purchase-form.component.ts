import {DatePipe} from '@angular/common'
import {Component, computed, effect, inject, signal, untracked} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {Divider} from 'primeng/divider'
import {Tab, TabList, TabPanel, TabPanels, Tabs} from 'primeng/tabs'
import {ExpenseSourceType} from '../../../../../api/cross-tier/core/expense/expense-source-type.enum'
import {
  DeliveryLineRevisionService
} from '../../../../../api/location-level/retail/delivery-revision/delivery-line-revision.service'
import {PaymentStatus} from '../../../../../api/location-level/retail/purchase/payment-status.enum'
import {PurchaseService} from '../../../../../api/location-level/retail/purchase/purchase.service'
import {
  PurchaseActivityService
} from '../../../../../api/location-level/retail/purchase_activity/purchase-activity.service'
import {
  PurchaseSessionSummaryService
} from '../../../../../api/location-level/retail/purchase_session/purchase-session-summary.service'
import {PurchaseSessionService} from '../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {
  ContextualExpenseGridComponent
} from '../../../../cross-tier/core/expenses/contextual-expense-grid/contextual-expense-grid.component'
import {AutoStretchDirective} from '../../../../reusable/auto-stretch.directive'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'
import {HidesSaleButtonComponent} from '../../../hides-sale-button.component'
import {PaymentGridComponent} from '../../supplier-payments/payment-grid/payment-grid.component'
import {PurchaseFormContext} from './form-utils/purchase-form-context'
import {PurchaseFormMode} from './form-utils/purchase-form-mode.enum'
import {PurchaseFormNavigator} from './form-utils/purchase-form-navigator'
import {PurchaseFormGeneralFieldsComponent} from './general-fields/general-fields.component'
import {DeliveryGridComponent} from '../../purchase-deliveries/delivery-grid/delivery-grid.component'
import {PurchaseLinesComponent} from './purchase-lines/purchase-lines.component'
import {PurchaseActivityLogComponent} from './purchase-activity-log/purchase-activity-log.component'
import {UnsavedPurchasesComponent} from '../unsaved-purchases/unsaved-purchases.component'

@Component({
  selector: 'esr-purchase-form',
  templateUrl: 'purchase-form.component.html',
  imports: [
    FormsModule,
    Tabs,
    TabList,
    Tab,
    TabPanels,
    TabPanel,
    PurchaseLinesComponent,
    DeliveryGridComponent,
    PaymentGridComponent,
    ContextualExpenseGridComponent,
    AutoStretchDirective,
    LoadingContainerComponent,
    PurchaseFormGeneralFieldsComponent,
    PurchaseActivityLogComponent,
    UnsavedPurchasesComponent,
    Divider,
    DatePipe
  ]
})
export class PurchaseFormComponent extends HidesSaleButtonComponent {

  private readonly purchaseService = inject(PurchaseService)
  private readonly deliveryLineRevisionService = inject(DeliveryLineRevisionService)
  private readonly purchaseFormContext = inject(PurchaseFormContext)
  private readonly purchaseFormNavigator = inject(PurchaseFormNavigator)
  private readonly purchaseSessionService = inject(PurchaseSessionService)
  private readonly purchaseSessionSummaryService = inject(PurchaseSessionSummaryService)
  private readonly purchaseActivityService = inject(PurchaseActivityService)

  readonly ExpenseSourceType = ExpenseSourceType
  readonly PurchaseFormMode = PurchaseFormMode

  readonly isDraftOrNew = this.purchaseFormContext.isDraftOrNew
  readonly isSessionMode = this.purchaseFormContext.isSessionMode
  readonly purchaseSession = this.purchaseFormContext.purchaseSession
  readonly formMode = this.purchaseFormNavigator.mode
  readonly purchaseId = computed(() => String(this.purchaseFormContext.purchaseId() ?? ''))
  readonly purchaseReference = this.purchaseFormContext.purchaseReference
  readonly supplierId = this.purchaseFormContext.supplierId
  readonly activeTab = signal<string | number | undefined>('items')

  readonly showPurchaseDetailTabs = computed(() =>
    !this.isDraftOrNew() && this.purchaseFormContext.hasSavedPurchaseDetails()
  )

  readonly canShowActivity = computed(() =>
    this.isSessionMode() && this.isDraftOrNew() && this.purchaseFormContext.sessionStarted()
  )

  readonly showActiveUserWarning = computed(() =>
    this.isSessionMode()
      && this.purchaseFormContext.sessionStarted()
      && this.purchaseSession().uiOptions.showActiveUserWarning
  )

  readonly isLoading = computed(() =>
    this.purchaseService.selectLoading()
      || this.deliveryLineRevisionService.selectLoading()
      || this.purchaseSessionService.selectLoading()
      || this.purchaseSessionSummaryService.selectLoading()
  )

  readonly canAddPayments = computed(() =>
    this.purchaseFormContext.purchaseForm.generalFields().value().paymentStatus !== PaymentStatus.FULLY_SETTLED
  )

  constructor() {
    super()
    effect(() => {
      const activeTab = this.activeTab()
      const sessionId = this.purchaseSession().id
      if (activeTab !== 'activity' || !this.canShowActivity()) return
      untracked(() => this.purchaseActivityService.loadActivityOnce(sessionId))
    })

    effect(() => {
      if (!this.canShowActivity()) {
        untracked(() => this.activeTab.set('items'))
      }
    })
  }

  onTabChange(value: string | number | undefined) {
    this.activeTab.set(value)
  }

  reloadFormFromStore() {
    const purchaseRecord = this.purchaseService.selectForId(this.purchaseId())
    if (purchaseRecord) {
      this.purchaseFormContext.initializeForm(purchaseRecord)
    }
  }

}
