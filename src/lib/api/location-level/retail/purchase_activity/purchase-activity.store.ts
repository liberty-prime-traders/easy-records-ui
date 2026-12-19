import {Injectable} from '@angular/core'
import {createBaseStore} from '../../../util/base-api/base.store'
import {PurchaseActivityEntry} from './purchase-activity.model'

@Injectable({providedIn: 'root'})
export class PurchaseActivityStore extends createBaseStore<PurchaseActivityEntry>() {
  readonly basePath = 'purchase-sessions'
}
