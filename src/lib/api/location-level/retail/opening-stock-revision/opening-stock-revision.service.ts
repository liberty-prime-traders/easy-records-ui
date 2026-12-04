import {Injectable} from '@angular/core'
import {Subscription} from 'rxjs'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {BaseService} from '../../../util/base-api/base.service'
import {OpeningStockLine} from '../opening-stock/opening-stock.model'
import {OpeningStockStore} from '../opening-stock/opening-stock.store'
import {OpeningStockRevisionRequest} from './opening-stock-revision-request.model'

@Injectable({providedIn: 'root'})
export class OpeningStockRevisionService extends BaseService<OpeningStockLine, OpeningStockRevisionRequest> {

  constructor(protected override readonly store: OpeningStockStore) {
    super(store)
  }

  revise(
    openingStockRevisionRequest: OpeningStockRevisionRequest,
    callbacks?: ApiCallbacks<OpeningStockLine>
  ): Subscription {
    return this.postRequest({
      body: openingStockRevisionRequest,
      callbacks,
      config: {urlSuffix: 'revisions', upsertOnSuccess: true}
    })
  }
}
