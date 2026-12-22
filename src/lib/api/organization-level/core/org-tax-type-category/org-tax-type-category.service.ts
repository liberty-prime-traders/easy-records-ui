import {Injectable, signal} from '@angular/core'
import {MultimapBaseService} from '../../../util/base-api/multimap-base.service'
import {OrgTaxTypeCategory} from './org-tax-type-category.model'
import {OrgTaxTypeCategoryStore} from './org-tax-type-category.store'

@Injectable({providedIn: 'root'})
export class OrgTaxTypeCategoryService extends MultimapBaseService<OrgTaxTypeCategory, never> {

  protected override keyPath: keyof OrgTaxTypeCategory = 'orgJurisdictionTaxTypeId'

  constructor(protected override readonly store: OrgTaxTypeCategoryStore) {
    super(store)
  }

  private readonly allClassesLoaded = signal(false)

  loadAllOnce() {
    if (this.allClassesLoaded()) {
      return
    }
    this.refetchRequest({
      config: {urlSuffix: 'all'},
      callbacks: {onSuccess: () => this.allClassesLoaded.set(true)}
    })
  }

  override invalidateAll(): void {
    this.allClassesLoaded.set(false)
    super.invalidateAll()
  }
}
