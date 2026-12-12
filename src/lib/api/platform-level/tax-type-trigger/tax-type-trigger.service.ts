import {Injectable} from '@angular/core'
import {BaseService} from '../../util/base-api/base.service'
import {TaxTypeTrigger} from './tax-type-trigger.model'
import {TaxTypeTriggerStore} from './tax-type-trigger.store'

@Injectable({providedIn: 'root'})
export class TaxTypeTriggerService extends BaseService<TaxTypeTrigger> {

  constructor(protected override readonly store: TaxTypeTriggerStore) {
    super(store)
  }
}
