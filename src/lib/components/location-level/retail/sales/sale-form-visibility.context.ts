import {computed, inject, Injectable, signal} from '@angular/core'
import {SELLING_REQUIRED} from '../../../../utils/access/access-requirement.model'
import {AccessRequirementService} from '../../../../utils/access/access-requirement.service'

@Injectable({providedIn: 'root'})
export class SaleFormVisibilityContext {

  private readonly accessRequirementService = inject(AccessRequirementService)

  private readonly _formIsVisible = signal(false)
  private readonly _newSaleButtonIsRequested = signal(true)

  readonly formIsVisible = this._formIsVisible.asReadonly()

  readonly newSaleButtonIsVisible = computed(() =>
    this._newSaleButtonIsRequested() && this.accessRequirementService.isMet(SELLING_REQUIRED)
  )

  showForm() {
    this._formIsVisible.set(true)
  }

  hideForm() {
    this._formIsVisible.set(false)
  }

  showSaleButton() {
    this._newSaleButtonIsRequested.set(true)
  }

  hideSaleButton() {
    this._newSaleButtonIsRequested.set(false)
  }

}
