import {Injectable} from '@angular/core'
import {Subscription} from 'rxjs'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {BaseService} from '../../../util/base-api/base.service'
import {OpeningStockRevisionPreview} from './opening-stock-revision-preview.model'
import {OpeningStockRevisionPreviewStore} from './opening-stock-revision-preview.store'
import {OpeningStockRevisionRequest} from './opening-stock-revision-request.model'

@Injectable({providedIn: 'root'})
export class OpeningStockRevisionPreviewService
  extends BaseService<OpeningStockRevisionPreview, OpeningStockRevisionRequest> {

  constructor(protected override readonly store: OpeningStockRevisionPreviewStore) {
    super(store)
  }

  preview(
    openingStockRevisionRequest: OpeningStockRevisionRequest,
    callbacks?: ApiCallbacks<OpeningStockRevisionPreview>
  ): Subscription {
    return this.postRequest({
      body: openingStockRevisionRequest,
      callbacks,
      config: {urlSuffix: 'revisions/preview'}
    })
  }
}
