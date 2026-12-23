import {PaginatedModel} from '../../../util/paginated-api/paginated.model'
import {StockCount} from './stock-count.model'

export interface StockCountSearchResult extends StockCount, PaginatedModel {
}
