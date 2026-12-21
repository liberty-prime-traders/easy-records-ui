import {Component, inject} from '@angular/core'
import {MessageService} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {CardModule} from 'primeng/card'
import {Divider} from 'primeng/divider'
import {OrgTaxTypeDefaultCategoryBackfillService} from '../../../../api/organization-level/retail/admin-data-fixes/org-tax-type-default-category-backfill.service'
import {SeedDataApplierService} from '../../../../api/organization-level/retail/admin-data-fixes/seed-data-applier.service'
import {LoadingContainerComponent} from '../../../reusable/loading-container/loading-container.component'
import {AdminDataFix, AdminDataFixItem} from './admin-data-fix-item.model'

@Component({
  selector: 'esr-admin-data-fixes',
  templateUrl: 'admin-data-fixes.component.html',
  imports: [ButtonDirective, CardModule, Divider, LoadingContainerComponent]
})
export class AdminDataFixesComponent {
  private readonly seedDataApplierService = inject(SeedDataApplierService)
  private readonly orgTaxTypeDefaultCategoryBackfillService = inject(OrgTaxTypeDefaultCategoryBackfillService)
  private readonly messageService = inject(MessageService)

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
      onSuccess: () => {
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
