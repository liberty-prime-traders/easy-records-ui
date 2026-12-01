import {Component, computed, inject, OnInit, signal, Signal} from '@angular/core'
import {RouterOutlet} from '@angular/router'
import {MenuItem} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {Card} from 'primeng/card'
import {Menu} from 'primeng/menu'
import {OrgMembershipUserService} from '../../api/organization-level/core/membership/org-membership-user.service'
import {OrgFeatureService} from '../../api/organization-level/core/org-feature/org-feature.service'
import {
  CHART_OF_ACCOUNTS_REQUIRED,
  GatedMenuItem,
  TAX_CONFIGURATION_REQUIRED
} from '../../utils/access/access-requirement.model'
import {AccessRequirementService} from '../../utils/access/access-requirement.service'
import {UserContextService} from '../../utils/services/auth/user-context.service'
import {AutoStretchDirective} from '../reusable/auto-stretch.directive'
import {OrganizationLaunchService} from '../welcome/top-navigation/organization-nav-content/organization-launch.service'

@Component({
  selector: 'esr-manage-organization',
  templateUrl: 'organization-dashboard.component.html',
  imports: [
    RouterOutlet,
    Menu,
    Card,
    ButtonDirective,
    AutoStretchDirective
  ]
})
export class OrganizationDashboardComponent implements OnInit {
  private readonly userContextService = inject(UserContextService)
  private readonly orgFeatureService = inject(OrgFeatureService)
  private readonly accessRequirementService = inject(AccessRequirementService)
  private readonly organizationLaunchService = inject(OrganizationLaunchService)
  private readonly orgMembershipUserService = inject(OrgMembershipUserService)

  private readonly organizationHomeMenuItems: MenuItem[] = [
    {label: 'Summary', icon: 'pi pi-home', routerLink: 'summary'},
  ]

  private readonly orgAdminSettings: MenuItem[] = [
    {label: 'Locations', icon: 'pi pi-map-marker', routerLink: 'locations'},
    {label: 'Users', icon: 'pi pi-users', routerLink: 'users'},
    {label: 'Join Requests', icon: 'pi pi-users', routerLink: 'join-requests'},
    {label: 'Admins', icon: 'pi pi-lock', routerLink: 'admins'},
    {label: 'Org Profile', icon: 'pi pi-cog', routerLink: 'profile'},
    {label: 'Features', icon: 'pi pi-sliders-h', routerLink: 'features'}
  ]

  private readonly businessSettingsMenuItems: MenuItem[] = [
    {label: 'Contacts', icon: 'pi pi-address-book', routerLink: 'contacts'},
    {label: 'Job Titles', icon: 'pi pi-gauge', routerLink: 'job-title'},
    {label: 'Units', icon: 'pi pi-percentage', routerLink: 'units'},
    {label: 'Payment Options', icon: 'pi pi-dollar', routerLink: 'payment-options'},
    {label: 'Tags', icon: 'pi pi-tags', routerLink: 'tags'},
    {label: 'Stock Movement Reasons', icon: 'pi pi-arrow-right-arrow-left', routerLink: 'stock-movement-reasons'},
  ]

  private readonly productSettingsMenuItems: MenuItem[] = [
    {label: 'Product Categories', icon: 'pi pi-palette', routerLink: 'product-category'},
    {label: 'Product Groups', icon: 'pi pi-clone', routerLink: 'product-groups'},
    {label: 'Product Lines', icon: 'pi pi-objects-column', routerLink: 'products'}
  ]

  private readonly transactionsMenuItems: GatedMenuItem[] = [
    {
      label: 'Fund Transfers',
      icon: 'pi pi-money-bill',
      routerLink: 'fund-transfers',
      requires: CHART_OF_ACCOUNTS_REQUIRED
    },
    {label: 'Loans', icon: 'pi pi-briefcase', routerLink: 'loans', requires: CHART_OF_ACCOUNTS_REQUIRED},
    {
      label: 'Journal Corrections',
      icon: 'pi pi-file-edit',
      routerLink: 'journal-corrections',
      requires: CHART_OF_ACCOUNTS_REQUIRED
    }
  ]

  private readonly financialSettingsMenuItems: GatedMenuItem[] = [
    {
      label: 'Chart of Accounts',
      icon: 'pi pi-book',
      routerLink: 'chart-of-accounts',
      requires: CHART_OF_ACCOUNTS_REQUIRED
    },
    {label: 'Expense Types', icon: 'pi pi-wallet', routerLink: 'expense-types', requires: CHART_OF_ACCOUNTS_REQUIRED},
    {
      label: 'Fiscal Periods',
      icon: 'pi pi-calendar',
      routerLink: 'fiscal-periods',
      requires: CHART_OF_ACCOUNTS_REQUIRED
    },
    {label: 'Tax Types', icon: 'pi pi-receipt', routerLink: 'tax-types', requires: TAX_CONFIGURATION_REQUIRED},
    {label: 'Tax Rates', icon: 'pi pi-calculator', routerLink: 'tax-rates', requires: TAX_CONFIGURATION_REQUIRED}
  ]

  private readonly reportingMenuItems: MenuItem[] = [
    {label: 'Snapshot', icon: 'pi pi-chart-bar', routerLink: 'daily-summary'}
  ]

  private readonly gatedMenuItems: Signal<GatedMenuItem[]> = computed(() => {
    if (!this.userContextService.isLibertyAdmin()) {
      return this.organizationHomeMenuItems
    }

    const menuItems: GatedMenuItem[] = [
      {label: 'Home', items: this.organizationHomeMenuItems},
      {label: 'Products', items: this.productSettingsMenuItems},
      {separator: true},
      {label: 'Business Settings', items: this.businessSettingsMenuItems, expanded: true, toggleable: true},
      {separator: true},
    ]

    menuItems.push({label: 'Transactions', items: this.transactionsMenuItems, expanded: false, toggleable: true})
    menuItems.push({label: 'Reports', items: this.reportingMenuItems, expanded: false, toggleable: true})
    menuItems.push({label: 'Finance', items: this.financialSettingsMenuItems, expanded: false, toggleable: true})

    if (this.userContextService.isOrganizationAdmin()) {
      menuItems.push({label: 'Admin Settings', toggleable: true, items: this.orgAdminSettings})
    }

    menuItems.push({separator: true})
    return menuItems
  })

  readonly menuItems: Signal<MenuItem[]> = this.accessRequirementService.visibleMenu(this.gatedMenuItems)

  readonly showMenu = signal(true)

  ngOnInit() {
    this.orgFeatureService.fetch()
    this.orgMembershipUserService.fetch()
    this.organizationLaunchService.proceedToSelectedOrganization()
  }
}
