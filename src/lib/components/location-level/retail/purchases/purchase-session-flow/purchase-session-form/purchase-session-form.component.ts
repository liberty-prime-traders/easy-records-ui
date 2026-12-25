import {DatePipe} from '@angular/common'
import {Component, computed, effect, inject, signal, untracked} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {Divider} from 'primeng/divider'
import {Tab, TabList, TabPanel, TabPanels, Tabs} from 'primeng/tabs'
import {
  PurchaseActivityService
} from '../../../../../../api/location-level/retail/purchase_activity/purchase-activity.service'
import {
  PurchaseSessionSummaryService
} from '../../../../../../api/location-level/retail/purchase_session/purchase-session-summary.service'
import {
  PurchaseSessionService
} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {AutoStretchDirective} from '../../../../../reusable/auto-stretch.directive'
import {LoadingContainerComponent} from '../../../../../reusable/loading-container/loading-container.component'
import {HidesSaleButtonComponent} from '../../../../hides-sale-button.component'
import {PurchaseSessionFormContext} from '../form-utils/purchase-session-form-context'
import {PurchaseSessionFormMode} from '../form-utils/purchase-session-form-mode.enum'
import {PurchaseSessionNavigator} from '../form-utils/purchase-session-navigator'
import {PurchaseActivityLogComponent} from '../purchase-activity-log/purchase-activity-log.component'
import {UnsavedPurchasesComponent} from '../unsaved-purchases/unsaved-purchases.component'
import {PurchaseSessionGeneralFieldsComponent} from './general-fields/purchase-session-general-fields.component'
import {PurchaseSessionLinesComponent} from './lines/purchase-session-lines.component'

@Component({
  selector: 'esr-purchase-session-form',
  templateUrl: 'purchase-session-form.component.html',
  imports: [
    FormsModule,
    Tabs,
    TabList,
    Tab,
    TabPanels,
    TabPanel,
    PurchaseSessionLinesComponent,
    AutoStretchDirective,
    LoadingContainerComponent,
    PurchaseSessionGeneralFieldsComponent,
    PurchaseActivityLogComponent,
    UnsavedPurchasesComponent,
    Divider,
    DatePipe
  ]
})
export class PurchaseSessionFormComponent extends HidesSaleButtonComponent {
  private readonly purchaseSessionFormContext = inject(PurchaseSessionFormContext)
  private readonly navigator = inject(PurchaseSessionNavigator)
  private readonly purchaseSessionService = inject(PurchaseSessionService)
  private readonly purchaseSessionSummaryService = inject(PurchaseSessionSummaryService)
  private readonly purchaseActivityService = inject(PurchaseActivityService)

  readonly PurchaseSessionFormMode = PurchaseSessionFormMode

  readonly purchaseSession = this.purchaseSessionFormContext.purchaseSession
  readonly formMode = this.navigator.mode
  readonly activeTab = signal<string | number | undefined>('items')

  readonly canShowActivity = computed(() => this.purchaseSessionFormContext.sessionStarted())

  readonly showActiveUserWarning = computed(() =>
    this.purchaseSessionFormContext.sessionStarted()
    && this.purchaseSession().uiOptions.showActiveUserWarning
  )

  readonly isLoading = computed(() =>
    this.purchaseSessionService.selectLoading() || this.purchaseSessionSummaryService.selectLoading()
  )
  readonly loadingText = computed(() =>
    this.purchaseSessionSummaryService.selectLoading() ? 'Checking for unsaved purchases...' : 'Saving...'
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
}
