import {Injectable} from '@angular/core'
import {BaseService} from '../../../util/base-api/base.service'
import {OrgDefaultPriceBasisChange, OrgPricingCard} from './org-pricing.model'
import {OrgPricingStore} from './org-pricing.store'

@Injectable({providedIn: 'root'})
export class OrgPricingService extends BaseService<OrgPricingCard, OrgDefaultPriceBasisChange> {

  constructor(protected override readonly store: OrgPricingStore) {
    super(store)
  }
}
