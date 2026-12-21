import {Injectable} from '@angular/core'
import {LibertyTreeNode} from '../../../../utils/types/liberty-tree-node'
import {AvailableTaxType} from './available-tax-type.model'
import {BaseStore, createBaseStore} from '../../../util/base-api/base.store'

@Injectable({providedIn: 'root'})
export class AvailableTaxTypesStore
  extends createBaseStore<LibertyTreeNode.EntityTreeNode<AvailableTaxType>>(LibertyTreeNode.TREE_NODE_ID_SELECTOR)
  implements BaseStore<LibertyTreeNode.EntityTreeNode<AvailableTaxType>> {

  readonly basePath = 'org-tax-types/available'

}
