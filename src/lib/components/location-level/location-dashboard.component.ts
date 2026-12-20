import {CdkDrag} from '@angular/cdk/drag-drop'
import {NgTemplateOutlet} from '@angular/common'
import {Component, computed, inject, OnInit, Signal, signal} from '@angular/core'
import {RouterOutlet} from '@angular/router'
import {MenuItem} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {Card} from 'primeng/card'
import {Menu} from 'primeng/menu'
import {LocationMembershipUserService} from '../../api/location-level/core/membership/location-membership-user.service'
import {LocationService} from '../../api/organization-level/core/location/location.service'
import {OrgMembershipUserService} from '../../api/organization-level/core/membership/org-membership-user.service'
import {
  GatedMenuItem,
  INVENTORY_MANAGEMENT_REQUIRED,
  PAYMENTS_REPORT_REQUIRED,
  SALES_REQUIRED
} from '../../utils/access/access-requirement.model'
import {AccessRequirementService} from '../../utils/access/access-requirement.service'
import {ModuleService} from '../../utils/access/module.service'
import {UserContextService} from '../../utils/services/auth/user-context.service'
import {AutoStretchDirective} from '../reusable/auto-stretch.directive'
import {SaleFormNavigator} from './retail/sales/form-utils/sale-form-navigator'
import {SaleFormVisibilityContext} from './retail/sales/sale-form-visibility.context'
import {SaleFormComponent} from './retail/sales/sale-form/sale-form.component'

@Component({
  selector: 'esr-private',
  imports: [
    RouterOutlet,
    ButtonDirective,
    Menu,
    Card,
    SaleFormComponent,
    CdkDrag,
    AutoStretchDirective,
    NgTemplateOutlet
  ],
  templateUrl: 'location-dashboard.component.html',
  styleUrls: ['sale-button.component.scss']
})
export class LocationDashboardComponent implements OnInit {

  readonly saleFormVisibilityContext = inject(SaleFormVisibilityContext)
  readonly saleFormNavigator = inject(SaleFormNavigator)
  private readonly orgMembershipUserService = inject(OrgMembershipUserService)
  private readonly locationMembershipUserService = inject(LocationMembershipUserService)
  private readonly userContextService = inject(UserContextService)
  private readonly accessRequirementService = inject(AccessRequirementService)
  private readonly locationService = inject(LocationService)
  private readonly moduleService = inject(ModuleService)

  readonly showNavigation = signal(true)

  private readonly commonTasksMenuItems: GatedMenuItem[] = [
    {label: 'Summary', icon: 'pi pi-home', routerLink: './', routerLinkActiveOptions: {exact: true}},
    {label: 'Daily Summary', icon: 'pi pi-chart-bar', routerLink: 'daily-summary', visible: false},
    {label: 'Products', icon: 'pi pi-objects-column', routerLink: 'products', requires: INVENTORY_MANAGEMENT_REQUIRED}
  ]

  private readonly transactionsMenuItems: GatedMenuItem[] = [
    {label: 'Sales', icon: 'pi pi-receipt', routerLink: 'sales', requires: SALES_REQUIRED},
    {label: 'Purchases', icon: 'pi pi-truck', routerLink: 'purchases', requires: INVENTORY_MANAGEMENT_REQUIRED},
    {
      label: 'Bulk Payment',
      icon: 'pi pi-wallet',
      routerLink: 'purchases-bulk-payment',
      requires: INVENTORY_MANAGEMENT_REQUIRED
    },
    {label: 'Taxes', icon: 'pi pi-money-bill', routerLink: 'taxes'},
    {
      label: 'Stock Transfers',
      icon: 'pi pi-send',
      routerLink: 'stock-transfer',
      requires: INVENTORY_MANAGEMENT_REQUIRED
    },
    {
      label: 'Stock Adjustments',
      icon: 'pi pi-sliders-h',
      routerLink: 'stock-adjustments',
      requires: INVENTORY_MANAGEMENT_REQUIRED
    },
    {label: 'Stock Counts', icon: 'pi pi-list-check', routerLink: 'stock-counts', requires: INVENTORY_MANAGEMENT_REQUIRED},
    {label: 'Expenses', icon: 'pi pi-wallet', routerLink: 'expenses'}
  ]

  private readonly reportsMenuItems: GatedMenuItem[] = [
    {label: 'Product Sales', icon: 'pi pi-chart-line', routerLink: 'reports/product-sales', requires: SALES_REQUIRED},
    {
      label: 'Product Purchases',
      icon: 'pi pi-truck',
      routerLink: 'reports/product-purchases',
      requires: INVENTORY_MANAGEMENT_REQUIRED
    },
    {label: 'Payments', icon: 'pi pi-dollar', routerLink: 'reports/payments', requires: PAYMENTS_REPORT_REQUIRED},
  ]

  private readonly adminSectionMenuItems: GatedMenuItem[] = [
    {label: 'Sync', icon: 'pi pi-sync', routerLink: 'sync', requires: INVENTORY_MANAGEMENT_REQUIRED},
    {label: 'Users', icon: 'pi pi-users', routerLink: 'users'},
    {label: 'Fixtures', icon: 'pi pi-box'}
  ]

  private readonly gatedMenuItems: Signal<GatedMenuItem[]> = computed(() => {
    if (!this.userContextService.isLibertyAdmin()) {
      return [
        ...this.commonTasksMenuItems,
        {label: 'Stock Counts', icon: 'pi pi-list-check', routerLink: 'stock-counts', requires: INVENTORY_MANAGEMENT_REQUIRED},
        {label: 'Sales', icon: 'pi pi-receipt', routerLink: 'sales', requires: SALES_REQUIRED}
      ]
    }
    return [
      {label: 'Menu', items: this.commonTasksMenuItems},
      {separator: true},
      {label: 'Transactions', items: this.transactionsMenuItems},
      {separator: true},
      {label: 'Reports', items: this.reportsMenuItems},
      {separator: true},
      {label: 'Admin Section', items: this.adminSectionMenuItems},
      {separator: true}
    ]
  })

  readonly menuItems: Signal<MenuItem[]> = this.accessRequirementService.visibleMenu(this.gatedMenuItems)

  ngOnInit(): void {
    this.locationService.fetch()
    this.locationMembershipUserService.fetch()
    this.orgMembershipUserService.fetch()
    this.moduleService.ensureLoaded$().subscribe()
  }
}
