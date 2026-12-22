import {Injectable} from '@angular/core'
import {BaseStore, createBaseStore} from '../../../util/base-api/base.store'
import {OrgTaxTypeCategory} from './org-tax-type-category.model'

@Injectable({providedIn: 'root'})
export class OrgTaxTypeCategoryStore
  extends createBaseStore<OrgTaxTypeCategory>()
  implements BaseStore<OrgTaxTypeCategory> {

  readonly basePath = 'org-tax-type-categories'
}
