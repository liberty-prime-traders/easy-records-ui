import {Injectable} from '@angular/core'
import {BaseStore, createBaseStore} from '../../../util/base-api/base.store'
import {StockCount} from './stock-count.model'

@Injectable({providedIn: 'root'})
export class StockCountStore
  extends createBaseStore<StockCount>((entity) => entity.id)
  implements BaseStore<StockCount> {

  readonly basePath = 'stock-counts'
}
