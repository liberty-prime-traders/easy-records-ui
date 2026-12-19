import {Injectable} from '@angular/core'
import {createBaseStore} from '../../../util/base-api/base.store'
import {PurchaseSession} from './purchase-session.model'

@Injectable({providedIn: 'root'})
export class PurchaseSessionStore extends createBaseStore<PurchaseSession>() {
  readonly basePath = 'purchase-sessions'
}
