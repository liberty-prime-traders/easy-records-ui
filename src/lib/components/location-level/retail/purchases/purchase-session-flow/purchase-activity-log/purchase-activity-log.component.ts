import {DatePipe} from '@angular/common'
import {Component, computed, inject, linkedSignal, signal} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {Checkbox} from 'primeng/checkbox'
import {ButtonDirective} from 'primeng/button'
import {Panel} from 'primeng/panel'
import {
  PurchaseActivityAction,
  PurchaseActivityOutcome
} from '../../../../../../api/location-level/retail/purchase_activity/purchase-activity.model'
import {
  PurchaseActivityService
} from '../../../../../../api/location-level/retail/purchase_activity/purchase-activity.service'
import {PrettifyEnumPipe} from '../../../../../../utils/pipes/prettify-enum.pipe'
import {AutoStretchDirective} from '../../../../../reusable/auto-stretch.directive'
import {FormFieldComponent} from '../../../../../reusable/form-field/form-field.component'
import {FormFieldLayout} from '../../../../../reusable/form-field/form-field-layout'
import {LoadingContainerComponent} from '../../../../../reusable/loading-container/loading-container.component'
import {PurchaseActivityDetailsPipe} from './purchase-activity-details.pipe'

@Component({
  selector: 'esr-purchase-activity-log',
  templateUrl: 'purchase-activity-log.component.html',
  imports: [
    LoadingContainerComponent,
    ButtonDirective,
    DatePipe,
    PurchaseActivityDetailsPipe,
    PrettifyEnumPipe,
    AutoStretchDirective,
    FormsModule,
    Checkbox,
    Panel,
    FormFieldComponent
  ]
})
export class PurchaseActivityLogComponent {
  private readonly purchaseActivityService = inject(PurchaseActivityService)

  readonly entries = this.purchaseActivityService.selectAll
  readonly loading = this.purchaseActivityService.selectLoading
  readonly loadFailed = this.purchaseActivityService.loadFailed
  readonly purchaseActivityOutcome = PurchaseActivityOutcome
  readonly formFieldLayout = FormFieldLayout

  readonly userOptions = computed(() => {
    const userNamesById = new Map(this.entries().map(entry => [entry.createdById, entry.createdByName]))
    return [...userNamesById].map(([userId, fullName]) => ({userId, fullName}))
  })

  readonly actionOptions = computed(() => [...new Set(this.entries().map(entry => entry.action))])

  readonly selectedUserIds = linkedSignal<string[], string[]>({
    source: () => this.userOptions().map(userOption => userOption.userId),
    computation: (availableUserIds, previous) =>
      (previous?.value ?? []).filter(userId => availableUserIds.includes(userId))
  })

  readonly selectedActions = linkedSignal<PurchaseActivityAction[], PurchaseActivityAction[]>({
    source: this.actionOptions,
    computation: (availableActions, previous) =>
      (previous?.value ?? []).filter(action => availableActions.includes(action))
  })

  readonly activitiesCollapsed = signal(true)

  readonly activitiesHeader = computed(() =>
    filterHeader('Activities', this.actionOptions().length, this.selectedActions().length, this.activitiesCollapsed())
  )

  retry() {
    this.purchaseActivityService.retry()
  }

  readonly filteredEntries = computed(() => {
    const selectedUserIds = new Set(this.selectedUserIds())
    const selectedActions = new Set(this.selectedActions())
    return this.entries().filter(entry => {
      const matchesUser = selectedUserIds.size === 0 || selectedUserIds.has(entry.createdById)
      const matchesAction = selectedActions.size === 0 || selectedActions.has(entry.action)
      return matchesUser && matchesAction
    })
  })
}

const filterHeader = (title: string, optionCount: number, selectedCount: number, collapsed: boolean): string => {
  const countedTitle = `${title} (${optionCount})`
  return collapsed && selectedCount > 0 ? `${countedTitle} · ${selectedCount} selected` : countedTitle
}
