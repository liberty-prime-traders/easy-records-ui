import {Injectable} from '@angular/core'
import {createPaginatedBaseStore, PaginatedBaseStore} from '../../../util/paginated-api/paginated-base.store'
import {StockCountSearchParameters} from './stock-count-search-parameters.model'
import {StockCountSearchResult} from './stock-count-search-result.model'

@Injectable({providedIn: 'root'})
export class StockCountSearchResultStore
  extends createPaginatedBaseStore<StockCountSearchResult, StockCountSearchParameters>()
  implements PaginatedBaseStore<StockCountSearchResult, StockCountSearchParameters> {

  readonly basePath = 'stock-counts'
}
