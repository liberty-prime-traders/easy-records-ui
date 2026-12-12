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

  // Rates and defaults change what is offered and what each class shows, so callers refresh after saving either.
  refreshAll() {
    this.allClassesLoaded.set(false)
    this.loadAllOnce()
  }

  override invalidateAll(): void {
    this.allClassesLoaded.set(false)
    super.invalidateAll()
  }
}
