import {Routes} from '@angular/router'
import {
  DailyBusinessSummaryComponent
} from '../../lib/components/cross-tier/retail/daily-business-summary/daily-business-summary.component'
import {
  LocationProductComponent
} from '../../lib/components/location-level/retail/location-products/location-product.component'
import {LocationSummaryComponent} from '../../lib/components/location-level/core/location-summary/location-summary.component'
import {LocationUserComponent} from '../../lib/components/location-level/core/location-user/location-user.component'
import {ExpensesComponent} from '../../lib/components/location-level/core/expenses/expenses.component'
import {
  ProductSalesCompareComponent
} from '../../lib/components/location-level/retail/reports/product-sales-report/product-compare/product-sales-compare.component'
import {
  ProductSalesDetailComponent
} from '../../lib/components/location-level/retail/reports/product-sales-report/product-detail/product-sales-detail.component'
import {
  ProductSalesReportComponent
} from '../../lib/components/location-level/retail/reports/product-sales-report/product-report/product-sales-report.component'
import {BulkPaymentComponent} from '../../lib/components/location-level/retail/purchase-bulk-payments/bulk-payment.component'
import {PurchaseComponent} from '../../lib/components/location-level/retail/purchases/purchase.component'
import {
  ProductPurchasesReportComponent
} from '../../lib/components/location-level/retail/reports/product-purchases-report/product-purchases-report.component'
import {PaymentsComponent} from '../../lib/components/location-level/retail/reports/payments/payments.component'
import {SalesComponent} from '../../lib/components/location-level/retail/sales/sales.component'
import {StockAdjustmentComponent} from '../../lib/components/location-level/retail/stock-adjustment/stock-adjustment.component'
import {StockTransferComponent} from '../../lib/components/location-level/retail/stock-transfer/stock-transfer.component'
import {SyncComponent} from '../../lib/components/location-level/retail/sync/sync.component'
import {TaxesComponent} from '../../lib/components/location-level/core/taxes/taxes.component'
import {requiring} from '../../lib/utils/access/access-requirement.guard'
import {RETAIL_REQUIRED, SELLING_REQUIRED} from '../../lib/utils/access/access-requirement.model'

// Every route under the pathless parent needs the retail product, so a new retail route is covered by adding it here.
const retailRoutes: Routes = [
  {path: 'products', component: LocationProductComponent},
  {path: 'purchases', component: PurchaseComponent},
  {path: 'purchases-bulk-payment', component: BulkPaymentComponent},
  {path: 'sync', component: SyncComponent},
  {path: 'sales', component: SalesComponent, ...requiring(SELLING_REQUIRED)},
  {path: 'stock-transfer', component: StockTransferComponent},
  {path: 'stock-adjustments', component: StockAdjustmentComponent},
  {path: 'reports/product-purchases', component: ProductPurchasesReportComponent},
  {path: 'reports/payments', component: PaymentsComponent},
  {
    path: 'reports/product-sales',
    ...requiring(SELLING_REQUIRED),
    children: [
      {path: '', component: ProductSalesReportComponent},
      {path: 'compare', component: ProductSalesCompareComponent},
      {path: 'detail', component: ProductSalesDetailComponent}
    ]
  }
]

export const locationRoutes: Routes = [
  {path: '', component: LocationSummaryComponent},
  {path: 'daily-summary', component: DailyBusinessSummaryComponent},
  {path: 'taxes', component: TaxesComponent},
  {path: 'expenses', component: ExpensesComponent},
  {path: 'users', component: LocationUserComponent},
  {path: '', ...requiring(RETAIL_REQUIRED), children: retailRoutes}
]
