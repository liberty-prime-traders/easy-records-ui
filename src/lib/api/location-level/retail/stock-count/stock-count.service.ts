import {Injectable} from '@angular/core'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {BaseService} from '../../../util/base-api/base.service'
import {StockCount, StockCountApprovalRequest, StockCountCreateRequest, StockCountLineUpdateRequest} from './stock-count.model'
import {StockCountStore} from './stock-count.store'

type StockCountWriteRequest = StockCountCreateRequest | StockCountLineUpdateRequest | StockCountApprovalRequest | boolean

@Injectable({providedIn: 'root'})
export class StockCountService extends BaseService<StockCount, StockCountWriteRequest> {
  constructor(protected override readonly store: StockCountStore) {
    super(store)
  }

  start(id: string, callbacks?: ApiCallbacks<StockCount>) {
    return this.postRequest({id, callbacks, config: {urlSuffix: 'start'}})
  }

  updateLine(id: string, lineId: string, body: StockCountLineUpdateRequest, callbacks?: ApiCallbacks<StockCount>) {
    return this.putRequest({id, body, callbacks, config: {urlSuffix: `lines/${lineId}`}})
  }

  updateBlind(id: string, blind: boolean, callbacks?: ApiCallbacks<StockCount>) {
    return this.putRequest({id, body: blind, callbacks, config: {urlSuffix: 'blind'}})
  }

  close(id: string, callbacks?: ApiCallbacks<StockCount>) {
    return this.postRequest({id, callbacks, config: {urlSuffix: 'close'}})
  }

  sendBack(id: string, callbacks?: ApiCallbacks<StockCount>) {
    return this.postRequest({id, callbacks, config: {urlSuffix: 'send-back'}})
  }

  approve(id: string, body: StockCountApprovalRequest, callbacks?: ApiCallbacks<StockCount>) {
    return this.postRequest({id, body, callbacks, config: {urlSuffix: 'approve'}})
  }
}
