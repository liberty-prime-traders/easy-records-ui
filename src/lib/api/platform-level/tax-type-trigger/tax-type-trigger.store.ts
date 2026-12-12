import {Injectable} from '@angular/core'
import {BaseStore, createBaseStore} from '../../util/base-api/base.store'
import {TaxTypeTrigger} from './tax-type-trigger.model'

@Injectable({providedIn: 'root'})
export class TaxTypeTriggerStore extends createBaseStore<TaxTypeTrigger>() implements BaseStore<TaxTypeTrigger> {
  readonly basePath = 'tax-type-triggers'
}
