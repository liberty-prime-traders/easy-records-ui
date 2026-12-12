import {Signal} from '@angular/core'
import {AdminDataFixRequestService} from '../../../../api/organization-level/retail/admin-data-fixes/admin-data-fix-request.service'

export enum AdminDataFix {
  SEED_DEFAULTS = 'SEED_DEFAULTS',
  SALE_ACTIVITY_BACKFILL_DRY_RUN = 'SALE_ACTIVITY_BACKFILL_DRY_RUN',
  SALE_ACTIVITY_BACKFILL = 'SALE_ACTIVITY_BACKFILL',
  ORG_TAX_TYPE_DEFAULT_CATEGORY_BACKFILL = 'ORG_TAX_TYPE_DEFAULT_CATEGORY_BACKFILL'
}

export interface AdminDataFixItem {
  fix: AdminDataFix
  title: string
  description: string
  buttonLabel: string
  successDetail: string
  requestService: AdminDataFixRequestService<unknown>
  onResult?: (result: unknown) => void
  isLoading: Signal<boolean>
}
