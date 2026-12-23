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
import {StockCountComponent} from '../../lib/components/location-level/retail/stock-count/stock-count.component'
import {StockTransferComponent} from '../../lib/components/location-level/retail/stock-transfer/stock-transfer.component'
import {SyncComponent} from '../../lib/components/location-level/retail/sync/sync.component'
import {TaxesComponent} from '../../lib/components/location-level/core/taxes/taxes.component'
import {requiring} from '../../lib/utils/access/access-requirement.guard'
import {
  INVENTORY_MANAGEMENT_REQUIRED,
  PAYMENTS_REPORT_REQUIRED,
  SALES_REQUIRED,
  TAXES_REQUIRED
} from '../../lib/utils/access/access-requirement.model'

const retailRoutes: Routes = [
  {path: 'products', component: LocationProductComponent},
  {path: 'purchases', component: PurchaseComponent},
  {path: 'purchases-bulk-payment', component: BulkPaymentComponent},
  {path: 'sync', component: SyncComponent},
  {path: 'sales', component: SalesComponent, ...requiring(SALES_REQUIRED)},
  {path: 'stock-transfer', component: StockTransferComponent},
  {path: 'stock-adjustments', component: StockAdjustmentComponent},
  {path: 'stock-counts/new', component: StockCountComponent},
  {path: 'stock-counts/:stockCountId/edit', component: StockCountComponent},
  {path: 'stock-counts/:stockCountId/count', component: StockCountComponent},
  {path: 'stock-counts/:stockCountId/review', component: StockCountComponent},
  {path: 'stock-counts', component: StockCountComponent},
  {path: 'reports/product-purchases', component: ProductPurchasesReportComponent},
  {
    path: 'reports/product-sales',
    ...requiring(SALES_REQUIRED),
    children: [
      {path: '', component: ProductSalesReportComponent},
      {path: 'compare', component: ProductSalesCompareComponent},
      {path: 'detail', component: ProductSalesDetailComponent}
    ]
  }
]

export const locationRoutes: Routes = [
  {path: '', component: LocationSummaryComponent},
  {path: 'daily-summary', component: DailyBusinessSummaryComponent, ...requiring(INVENTORY_MANAGEMENT_REQUIRED)},
  {path: 'taxes', component: TaxesComponent, ...requiring(TAXES_REQUIRED)},
  {path: 'reports/payments', component: PaymentsComponent, ...requiring(PAYMENTS_REPORT_REQUIRED)},
  {path: 'expenses', component: ExpensesComponent},
  {path: 'users', component: LocationUserComponent},
  {path: '', ...requiring(INVENTORY_MANAGEMENT_REQUIRED), children: retailRoutes}
]
