import {StockCountStatus} from './stock-count-status.enum'

export interface StockCountSearchParameters {
  fromDate?: string
  toDate?: string
  statuses?: StockCountStatus[]
}
