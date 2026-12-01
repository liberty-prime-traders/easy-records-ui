import {Injectable} from '@angular/core'
import {AdminDataFixRequestService} from './admin-data-fix-request.service'
import {SaleActivityBackfillOutcome} from './sale-activity-backfill-outcome.model'

@Injectable({providedIn: 'root'})
export class SaleActivityBackfillDryRunService extends AdminDataFixRequestService<SaleActivityBackfillOutcome> {
  protected readonly path = '/secured/admin-data/sale-activity/backfill/preview'
}
