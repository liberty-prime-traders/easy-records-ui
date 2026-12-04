import {Injectable} from '@angular/core'
import {BaseStore, createBaseStore} from '../../../util/base-api/base.store'
import {OpeningStockRevisionPreview} from './opening-stock-revision-preview.model'

@Injectable({providedIn: 'root'})
export class OpeningStockRevisionPreviewStore
  extends createBaseStore<OpeningStockRevisionPreview>(preview => preview.openingStockId)
  implements BaseStore<OpeningStockRevisionPreview> {

  readonly basePath = 'opening-stock'
}
