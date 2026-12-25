import {Component, computed, inject, model, OnInit} from '@angular/core'
import {Badge} from 'primeng/badge'
import {ButtonDirective} from 'primeng/button'
import {Divider} from 'primeng/divider'
import {Tab, TabList, TabPanel, TabPanels, Tabs} from 'primeng/tabs'
import {PurchaseSearchResultService} from '../../../../../api/location-level/retail/purchase/purchase-search-result.service'
import {PurchaseSearchSummaryService} from '../../../../../api/location-level/retail/purchase/purchase-search-summary.service'
import {ContactService} from '../../../../../api/organization-level/core/contact/contact.service'
import {AutoStretchDirective} from '../../../../reusable/auto-stretch.directive'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'
import {PurchaseFormActionsComponent} from '../purchase-fom-actions/purchase-fom-actions.component'
import {PurchaseFormContext} from '../purchase-form/form-utils/purchase-form-context'
import {PurchaseSessionFormMode} from './form-utils/purchase-session-form-mode.enum'
import {PurchaseSessionFormContext} from './form-utils/purchase-session-form-context'
import {PurchaseSessionNavigator} from './form-utils/purchase-session-navigator'
import {PurchaseFormComponent} from '../purchase-form/purchase-form.component'
import {PurchaseSessionActionsComponent} from './purchase-session-actions/purchase-session-actions.component'
import {PurchaseSessionFormComponent} from './purchase-session-form/purchase-session-form.component'
import {PurchaseSessionGridComponent} from './purchase-session-grid/purchase-session-grid.component'
import {PurchasesFilterReadonlyComponent} from '../purchases-filter/purchases-filter-readonly.component'
import {PurchasesFilterComponent} from '../purchases-filter/purchases-filter.component'
import {PurchasesFilterState} from '../purchases-filter/purchases-filter.state'
import {PurchasesSummaryComponent} from '../purchases-summary.component'

@Component({
  selector: 'esr-purchase-session-page',
  templateUrl: 'purchase-session-page.component.html',
  providers: [PurchaseSessionFormContext, PurchaseSessionNavigator, PurchaseFormContext],
  imports: [
    ButtonDirective,
    PurchaseSessionGridComponent,
    PurchaseFormComponent,
    PurchaseSessionFormComponent,
    PurchaseSessionActionsComponent,
    LoadingContainerComponent,
    PurchasesFilterComponent,
    PurchasesFilterReadonlyComponent,
    PurchasesSummaryComponent,
    Divider,
    Tab,
    Tabs,
    TabList,
    Badge,
    TabPanels,
    TabPanel,
    AutoStretchDirective,
    PurchaseFormActionsComponent
  ]
})
export class PurchaseSessionPageComponent implements OnInit {
  private readonly purchaseSearchResultService = inject(PurchaseSearchResultService)
  private readonly purchaseSearchSummaryService = inject(PurchaseSearchSummaryService)
  private readonly contactService = inject(ContactService)
  private readonly filterState = inject(PurchasesFilterState)
  private readonly purchaseSessionFormContext = inject(PurchaseSessionFormContext)
  private readonly confirmedPurchaseFormContext = inject(PurchaseFormContext)
  private readonly purchaseSessionNavigator = inject(PurchaseSessionNavigator)

  readonly PurchaseSessionFormMode = PurchaseSessionFormMode
  readonly sessionFormIsVisible = this.purchaseSessionFormContext.formIsVisible
  readonly confirmedFormIsVisible = this.confirmedPurchaseFormContext.formIsVisible
  readonly formIsVisible = computed(() => this.sessionFormIsVisible() || this.confirmedFormIsVisible())
  readonly formMode = this.purchaseSessionNavigator.mode
  readonly purchaseCount = this.purchaseSearchSummaryService.purchaseCount
  readonly selectedTab = model<'summary' | 'purchases'>('purchases')

  readonly loading = computed(() =>
    this.purchaseSearchSummaryService.selectLoading()
      || this.contactService.selectLoading()
  )

  ngOnInit() {
    this.onSelectedTabChange(this.selectedTab())
    this.contactService.fetch()
  }

  onSelectedTabChange(tab?: string | number) {
    const selectedTab = tab as 'summary' | 'purchases'
    this.selectedTab.set(selectedTab)
    if (selectedTab === 'purchases') {
      this.purchaseSearchResultService.refetch(this.filterState.filterParams())
    }
  }

  startNewPurchase() {
    this.purchaseSessionNavigator.openForNewPurchase()
  }

  back() {
    if (this.formMode() === PurchaseSessionFormMode.PICKER) {
      this.purchaseSessionNavigator.closeForm()
    } else {
      this.purchaseSessionNavigator.backFromForm()
    }
  }
}
