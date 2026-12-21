import {Signal} from '@angular/core'
import {AdminDataFixRequestService} from '../../../../api/organization-level/retail/admin-data-fixes/admin-data-fix-request.service'

export enum AdminDataFix {
  SEED_DEFAULTS = 'SEED_DEFAULTS',
  ORG_TAX_TYPE_DEFAULT_CATEGORY_BACKFILL = 'ORG_TAX_TYPE_DEFAULT_CATEGORY_BACKFILL'
}

export interface AdminDataFixItem {
  fix: AdminDataFix
  title: string
  description: string
  buttonLabel: string
  successDetail: string
  requestService: AdminDataFixRequestService<unknown>
  isLoading: Signal<boolean>
}
