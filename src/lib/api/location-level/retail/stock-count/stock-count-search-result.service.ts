import {Injectable} from '@angular/core'
import {PaginatedBaseService} from '../../../util/paginated-api/paginated-base.service'
import {StockCountSearchParameters} from './stock-count-search-parameters.model'
import {StockCountSearchResult} from './stock-count-search-result.model'
import {StockCountSearchResultStore} from './stock-count-search-result.store'

@Injectable({providedIn: 'root'})
export class StockCountSearchResultService
  extends PaginatedBaseService<StockCountSearchResult, StockCountSearchParameters> {
  protected override readonly defaultCursor = ''

  constructor(protected override readonly store: StockCountSearchResultStore) {
    super(store)
  }
}
