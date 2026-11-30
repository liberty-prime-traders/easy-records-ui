import {Component, computed, inject, linkedSignal, signal} from '@angular/core'
import {DatePipe} from '@angular/common'
import {FormsModule} from '@angular/forms'
import {Checkbox} from 'primeng/checkbox'
import {Panel} from 'primeng/panel'
import {
  SaleActivityAction,
  SaleActivityEntry,
  SaleActivityOutcome
} from '../../../../../api/location-level/retail/sale_activity/sale-activity.model'
import {SaleActivityService} from '../../../../../api/location-level/retail/sale_activity/sale-activity.service'
import {PrettifyEnumPipe} from '../../../../../utils/pipes/prettify-enum.pipe'
import {FormFieldComponent} from '../../../../reusable/form-field/form-field.component'
import {FormFieldLayout} from '../../../../reusable/form-field/form-field-layout'
import {SaleActivityDetailsPipe} from './sale-activity-details.pipe'
import {AutoStretchDirective} from '../../../../reusable/auto-stretch.directive'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'

@Component({
  selector: 'esr-sale-activity-log',
  templateUrl: 'sale-activity-log.component.html',
  imports: [
    LoadingContainerComponent, DatePipe, SaleActivityDetailsPipe,
    PrettifyEnumPipe, AutoStretchDirective,
    FormsModule, Checkbox, Panel, FormFieldComponent,
  ]
})
export class SaleActivityLogComponent {
  private readonly saleActivityService = inject(SaleActivityService)

  readonly entries = this.saleActivityService.selectAll
  readonly loading = this.saleActivityService.selectLoading
  readonly saleActivityOutcome = SaleActivityOutcome
  readonly formFieldLayout = FormFieldLayout

  readonly userOptions = computed(() => {
    const userNamesById = new Map(this.entries().map(entry => [entry.createdById, entry.createdByName]))
    return [...userNamesById].map(([userId, fullName]) => ({userId, fullName}))
  })

  readonly productOptions = computed(() =>
    [...new Set(this.entries().map(productOf).filter((product): product is string => product !== null))].sort()
  )

  readonly actionOptions = computed(() => [...new Set(this.entries().map(entry => entry.action))])

  readonly selectedUserIds = linkedSignal<string[], string[]>({
    source: () => this.userOptions().map(userOption => userOption.userId),
    computation: (availableUserIds, previous) =>
      (previous?.value ?? []).filter(userId => availableUserIds.includes(userId))
  })

  readonly selectedProducts = linkedSignal<string[], string[]>({
    source: this.productOptions,
    computation: (availableProducts, previous) =>
      (previous?.value ?? []).filter(product => availableProducts.includes(product))
  })

  readonly selectedActions = linkedSignal<SaleActivityAction[], SaleActivityAction[]>({
    source: this.actionOptions,
    computation: (availableActions, previous) =>
      (previous?.value ?? []).filter(action => availableActions.includes(action))
  })

  readonly activitiesCollapsed = signal(true)
  readonly productsCollapsed = signal(true)

  readonly activitiesHeader = computed(() =>
    filterHeader('Activities', this.actionOptions().length, this.selectedActions().length, this.activitiesCollapsed())
  )

  readonly productsHeader = computed(() =>
    filterHeader('Products', this.productOptions().length, this.selectedProducts().length, this.productsCollapsed())
  )

  readonly filteredEntries = computed(() => {
    const selectedUserIds = new Set(this.selectedUserIds())
    const selectedProducts = new Set(this.selectedProducts())
    const selectedActions = new Set(this.selectedActions())
    return this.entries().filter(entry => {
      const product = productOf(entry)
      const matchesUser = selectedUserIds.size === 0 || selectedUserIds.has(entry.createdById)
      const matchesProduct = selectedProducts.size === 0 || (product !== null && selectedProducts.has(product))
      const matchesAction = selectedActions.size === 0 || selectedActions.has(entry.action)
      return matchesUser && matchesProduct && matchesAction
    })
  })
}

const PRODUCT_DETAIL_KEY = 'product'

const productOf = (entry: SaleActivityEntry): string | null => {
  const productDetail = entry.details.find(detailEntry => detailEntry.key === PRODUCT_DETAIL_KEY)
  return productDetail ? String(productDetail.value) : null
}

const filterHeader = (title: string, optionCount: number, selectedCount: number, collapsed: boolean): string => {
  const countedTitle = `${title} (${optionCount})`
  return collapsed && selectedCount > 0 ? `${countedTitle} · ${selectedCount} selected` : countedTitle
}
