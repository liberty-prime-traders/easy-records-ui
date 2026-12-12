import {Injectable} from '@angular/core'
import {AdminDataFixRequestService} from './admin-data-fix-request.service'

@Injectable({providedIn: 'root'})
export class OrgTaxTypeDefaultCategoryBackfillService extends AdminDataFixRequestService {
  protected readonly path = '/secured/admin-data/org-tax-type-default-category/backfill'
}
