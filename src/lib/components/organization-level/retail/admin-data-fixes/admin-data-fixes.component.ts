import {Component, inject, signal} from '@angular/core'
import {MessageService} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {CardModule} from 'primeng/card'
import {Divider} from 'primeng/divider'
import {TableModule} from 'primeng/table'
import {OrgTaxTypeDefaultCategoryBackfillService} from '../../../../api/organization-level/retail/admin-data-fixes/org-tax-type-default-category-backfill.service'
import {SaleActivityBackfillDryRunService} from '../../../../api/organization-level/retail/admin-data-fixes/sale-activity-backfill-dry-run.service'
import {SaleActivityBackfillOutcome} from '../../../../api/organization-level/retail/admin-data-fixes/sale-activity-backfill-outcome.model'
import {SaleActivityBackfillService} from '../../../../api/organization-level/retail/admin-data-fixes/sale-activity-backfill.service'
import {SeedDataApplierService} from '../../../../api/organization-level/retail/admin-data-fixes/seed-data-applier.service'
import {LoadingContainerComponent} from '../../../reusable/loading-container/loading-container.component'
import {AdminDataFix, AdminDataFixItem} from './admin-data-fix-item.model'

@Component({
  selector: 'esr-admin-data-fixes',
  templateUrl: 'admin-data-fixes.component.html',
  imports: [ButtonDirective, CardModule, Divider, LoadingContainerComponent, TableModule]
})
export class AdminDataFixesComponent {
  private readonly seedDataApplierService = inject(SeedDataApplierService)
  private readonly saleActivityBackfillDryRunService = inject(SaleActivityBackfillDryRunService)
  private readonly saleActivityBackfillService = inject(SaleActivityBackfillService)
  private readonly orgTaxTypeDefaultCategoryBackfillService = inject(OrgTaxTypeDefaultCategoryBackfillService)
  private readonly messageService = inject(MessageService)

  readonly saleActivityPreview = signal<SaleActivityBackfillOutcome | null>(null)
  readonly previewFix = AdminDataFix.SALE_ACTIVITY_BACKFILL_DRY_RUN

  readonly adminDataFixItems: AdminDataFixItem[] = [
    {
      fix: AdminDataFix.SEED_DEFAULTS,
      title: 'Initial Data',
      description: 'We recommend some initial data to be loaded onto each new organization to help them get started. ' +
        'This data includes unit values, product categories, and more. It is very likely that this data was loaded ' +
        'when your organization was created. If you are not seeing any of this data, or if you just want to reload it, ' +
        'use the button. This will not affect any existing data in your organization.',
      buttonLabel: 'Reload Initial Data',
      successDetail: 'Request completed with success',
      requestService: this.seedDataApplierService,
      isLoading: this.seedDataApplierService.isLoading
    },
    {
      fix: AdminDataFix.SALE_ACTIVITY_BACKFILL_DRY_RUN,
      title: 'Sale History Preview',
      description: 'Sales made before sale history was recorded have no history. This checks every location and ' +
        'shows below how many sales would get history and how many have nothing to recover it from. It changes ' +
        'nothing, so run it before the backfill.',
      buttonLabel: 'Preview Sale History',
      successDetail: 'Preview ready',
      onResult: (result) => this.saleActivityPreview.set(result as SaleActivityBackfillOutcome),
      requestService: this.saleActivityBackfillDryRunService,
      isLoading: this.saleActivityBackfillDryRunService.isLoading
    },
    {
      fix: AdminDataFix.SALE_ACTIVITY_BACKFILL,
      title: 'Sale History',
      description: 'Writes the history of sales made before sale history was recorded, in every location, from the ' +
        'changes already kept for each sale. Sales that already have history are skipped, so it is safe to run ' +
        'again. Rows are marked as backfilled. It runs in the background; completion is written to the server log.',
      buttonLabel: 'Backfill Sale History',
      successDetail: 'Backfill started. Check the server log for completion',
      requestService: this.saleActivityBackfillService,
      isLoading: this.saleActivityBackfillService.isLoading
    },
    {
      fix: AdminDataFix.ORG_TAX_TYPE_DEFAULT_CATEGORY_BACKFILL,
      title: 'Tax Type Defaults',
      description: 'Tax types added before default tax categories existed have no default. This gives each of them ' +
        'a Standard default starting on the day the tax type was added. Tax types that already have a default ' +
        'are skipped, so it is safe to run again.',
      buttonLabel: 'Set Tax Type Defaults',
      successDetail: 'Tax type defaults set',
      requestService: this.orgTaxTypeDefaultCategoryBackfillService,
      isLoading: this.orgTaxTypeDefaultCategoryBackfillService.isLoading
    }
  ]

  runAdminDataFix(adminDataFixItem: AdminDataFixItem) {
    adminDataFixItem.requestService.run({
      onSuccess: (result) => {
        adminDataFixItem.onResult?.(result)
        this.messageService.add({
          summary: 'Success',
          detail: adminDataFixItem.successDetail,
          severity: 'success'
        })
      },
      onFail: (_) => this.messageService.add({
        summary: 'Error',
        detail: 'Request failed',
        severity: 'error'
      })
    })
  }
}
