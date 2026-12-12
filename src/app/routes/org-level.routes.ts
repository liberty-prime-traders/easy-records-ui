import {Routes} from '@angular/router'
import {ContactComponent} from '../../lib/components/organization-level/core/contact/contact.component'
import {JobTitleComponent} from '../../lib/components/organization-level/core/job-title/job-title.component'
import {ProductCategoryComponent} from '../../lib/components/organization-level/retail/product-category/product-category.component'
import {
  EndUserJoinRequestComponent
} from '../../lib/components/organization-level/core/end-user-join-request/end-user-join-request.component'
import {
  LocationModulesComponent
} from '../../lib/components/organization-level/core/module/location-modules.component'
import {
  OrganizationModulesComponent
} from '../../lib/components/organization-level/core/module/organization-modules.component'
import {LocationsComponent} from '../../lib/components/organization-level/core/locations/locations.component'
import {
  OrganizationAdminComponent
} from '../../lib/components/organization-level/core/organization-admin/organization-admin.component'
import {
  OrganizationProfileComponent
} from '../../lib/components/organization-level/core/organization-profile/organization-profile.component'
import {
  OrganizationSummaryComponent
} from '../../lib/components/organization-level/core/organization-summary/organization-summary.component'
import {
  OrganizationUserComponent
} from '../../lib/components/organization-level/core/organization-user/organization-user.component'
import {PaymentOptionComponent} from '../../lib/components/organization-level/core/payment-option/payment-option.component'
import {ProductGroupComponent} from '../../lib/components/organization-level/retail/product-group/product-group.component'
import {
  OrganizationProductComponent
} from '../../lib/components/organization-level/retail/products/organization-product.component'
import {TagComponent} from '../../lib/components/organization-level/core/tag/tag.component'
import {UnitTreeComponent} from '../../lib/components/organization-level/retail/units/unit-tree.component'
import {
  OrgTaxTypeComponent
} from '../../lib/components/organization-level/core/org-tax-type/org-tax-type.component'
import {TaxRateComponent} from '../../lib/components/organization-level/core/tax-rate/tax-rate.component'
import {OrgPricingComponent} from '../../lib/components/organization-level/core/org-pricing/org-pricing.component'
import {ChartOfAccountsComponent} from '../../lib/components/organization-level/core/chart-of-accounts/chart-of-accounts.component'
import {ExpenseTypeComponent} from '../../lib/components/organization-level/core/expense-type/expense-type.component'
import {
  StockMovementReasonComponent
} from '../../lib/components/organization-level/retail/stock-movement-reason/stock-movement-reason.component'
import {FundTransferComponent} from '../../lib/components/organization-level/core/fund-transfer/fund-transfer.component'
import {JournalCorrectionsComponent} from '../../lib/components/organization-level/core/journal-corrections/journal-corrections.component'
import {LoanComponent} from '../../lib/components/organization-level/core/loan/loan.component'
import {
  DailyBusinessSummaryComponent
} from '../../lib/components/cross-tier/retail/daily-business-summary/daily-business-summary.component'
import {FiscalPeriodsComponent} from '../../lib/components/organization-level/core/fiscal-periods/fiscal-periods.component'

export const orgManagementRoutes: Routes = [
  {path: 'summary', component: OrganizationSummaryComponent},
  {path: 'daily-summary', component: DailyBusinessSummaryComponent},
  {path: 'product-category', component: ProductCategoryComponent},
  {path: 'job-title', component: JobTitleComponent},
  {path: 'units', component: UnitTreeComponent},
  {path: 'products', component: OrganizationProductComponent},
  {path: 'product-groups', component: ProductGroupComponent},
  {path: 'payment-options', component: PaymentOptionComponent},
  {path: 'tags', component: TagComponent},
  {path: 'contacts', component: ContactComponent},
  {path: 'stock-movement-reasons', component: StockMovementReasonComponent},

  {path: 'locations', component: LocationsComponent},
  {path: 'profile', component: OrganizationProfileComponent},
  {path: 'admins', component: OrganizationAdminComponent},
  {path: 'join-requests', component: EndUserJoinRequestComponent},
  {path: 'users', component: OrganizationUserComponent},
  {path: 'tax-types', component: OrgTaxTypeComponent},
  {path: 'tax-rates', component: TaxRateComponent},
  {path: 'org-pricing', component: OrgPricingComponent},
  {path: 'modules', component: OrganizationModulesComponent},
  {path: 'location-modules', component: LocationModulesComponent},
  {path: 'chart-of-accounts', component: ChartOfAccountsComponent},
  {path: 'expense-types', component: ExpenseTypeComponent},
  {path: 'fiscal-periods', component: FiscalPeriodsComponent},
  {path: 'fund-transfers', component: FundTransferComponent},
  {path: 'journal-corrections', component: JournalCorrectionsComponent},
  {path: 'loans', component: LoanComponent},
  {path: '', redirectTo: 'summary', pathMatch: 'full'}
]
