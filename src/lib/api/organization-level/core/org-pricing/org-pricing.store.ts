import {Injectable} from '@angular/core'
import {BaseStore, createBaseStore} from '../../../util/base-api/base.store'
import {OrgPricingCard} from './org-pricing.model'

@Injectable({providedIn: 'root'})
export class OrgPricingStore extends createBaseStore<OrgPricingCard>() implements BaseStore<OrgPricingCard> {
  readonly basePath = 'org-pricing'
}
