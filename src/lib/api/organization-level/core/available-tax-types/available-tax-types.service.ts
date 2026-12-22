import {HttpClient} from '@angular/common/http'
import {inject, Injectable} from '@angular/core'
import {LibertyTreeNode} from '../../../../utils/types/liberty-tree-node'
import {AvailableTaxType} from './available-tax-type.model'
import {FetchService} from '../../../util/base-api/fetch-service'
import {AvailableTaxTypesStore} from './available-tax-types.store'

@Injectable({providedIn: 'root'})
export class AvailableTaxTypesService extends FetchService<LibertyTreeNode.EntityTreeNode<AvailableTaxType>> {

  constructor(protected override readonly store: AvailableTaxTypesStore) {
    super(store, inject(HttpClient))
  }
}
