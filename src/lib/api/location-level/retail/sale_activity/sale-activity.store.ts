import {Injectable} from '@angular/core'
import {BaseStore, createBaseStore} from '../../../util/base-api/base.store'
import {SaleActivityEntry} from './sale-activity.model'

@Injectable({providedIn: 'root'})
export class SaleActivityStore extends createBaseStore<SaleActivityEntry>()
  implements BaseStore<SaleActivityEntry> {
  readonly basePath = 'sale-sessions'
}
