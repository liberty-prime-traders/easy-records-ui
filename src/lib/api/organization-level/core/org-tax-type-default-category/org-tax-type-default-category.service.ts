import {Injectable, signal} from '@angular/core'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {MultimapBaseService} from '../../../util/base-api/multimap-base.service'
import {TaxCategory} from '../../../platform-level/tax-type/tax-category.enum'
import {OrgTaxTypeDefaultCategory} from './org-tax-type-default-category.model'
import {OrgTaxTypeDefaultCategoryStore} from './org-tax-type-default-category.store'

export interface OrgTaxTypeDefaultCategoryChangePayload {
  orgJurisdictionTaxTypeId: string
  taxCategory: TaxCategory
  startDate: string
}

@Injectable({providedIn: 'root'})
export class OrgTaxTypeDefaultCategoryService
  extends MultimapBaseService<OrgTaxTypeDefaultCategory, OrgTaxTypeDefaultCategoryChangePayload> {

  protected override keyPath: keyof OrgTaxTypeDefaultCategory = 'orgJurisdictionTaxTypeId'

  constructor(protected override readonly store: OrgTaxTypeDefaultCategoryStore) {
    super(store)
  }

  private readonly allDefaultsLoaded = signal(false)

  loadAllOnce() {
    if (this.allDefaultsLoaded()) {
      return
    }
    this.refetchRequest({
      config: {urlSuffix: 'all'},
      callbacks: {onSuccess: () => this.allDefaultsLoaded.set(true)}
    })
  }

  override invalidateAll(): void {
    this.allDefaultsLoaded.set(false)
    super.invalidateAll()
  }

  changeDefault(payload: OrgTaxTypeDefaultCategoryChangePayload, callbacks?: ApiCallbacks<OrgTaxTypeDefaultCategory>) {
    return this.post(payload, callbacks)
  }

  deleteFutureDefault(id: string, callbacks?: ApiCallbacks<OrgTaxTypeDefaultCategory>) {
    return this.deleteRequest({id, callbacks, config: {upsertResponseOnDelete: true}})
  }
}
