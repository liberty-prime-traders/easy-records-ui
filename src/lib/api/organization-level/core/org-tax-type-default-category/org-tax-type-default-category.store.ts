import {Injectable} from '@angular/core'
import {BaseStore, createBaseStore} from '../../../util/base-api/base.store'
import {OrgTaxTypeDefaultCategory} from './org-tax-type-default-category.model'

@Injectable({providedIn: 'root'})
export class OrgTaxTypeDefaultCategoryStore
  extends createBaseStore<OrgTaxTypeDefaultCategory>()
  implements BaseStore<OrgTaxTypeDefaultCategory> {

  readonly basePath = 'org-tax-type-default-categories'
}
