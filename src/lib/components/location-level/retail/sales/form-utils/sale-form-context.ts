import {computed, inject, Injectable, signal} from '@angular/core'
import {form} from '@angular/forms/signals'
import {SaleActivityService} from '../../../../../api/location-level/retail/sale_activity/sale-activity.service'
import {ProductWithAvailability} from '../../../../../api/location-level/retail/product-lookup/product-with-availability.model'
import {defaultSaleSession} from '../../../../../api/location-level/retail/sale_session/sale-session-default.value'
import {
  SaleSessionLineAddRequest,
  SaleSessionLineUpdateRequest
} from '../../../../../api/location-level/retail/sale_session/sale-session-requests.model'
import {SaleSession, SessionIdentity} from '../../../../../api/location-level/retail/sale_session/sale-session.model'
import {SaleSessionService} from '../../../../../api/location-level/retail/sale_session/sale-session.service'
import {SaleFormDefinition} from './sale-form.definition'
import {SaleLineFormDefinition} from './sale-line-form.definition'

export interface SaleLineRequestChange {
  newProduct?: ProductWithAvailability
  removedIdentity?: SessionIdentity
}

@Injectable({providedIn: 'root'})
export class SaleFormContext {

  private readonly saleSessionService = inject(SaleSessionService)
  private readonly saleActivityService = inject(SaleActivityService)

  private readonly _saleSession = signal<SaleSession>(defaultSaleSession())

  readonly currentContactId = computed(() => this.saleSession().contactId)
  readonly saleSession = this._saleSession.asReadonly()
  private readonly saleFormValue = signal(SaleFormDefinition.createDefault())
  readonly saleLines = computed(() => this.saleFormValue().saleLines)
  readonly payments = computed(() => this.saleSession().salePayments)

  // Set once a sale is confirmed so the printed receipt stays on screen; cleared by any other session load.
  private readonly awaitingFreshFormAfterPrint = signal(false)

  private readonly _autoPrintAfterConfirm = signal(false)
  readonly autoPrintAfterConfirm = this._autoPrintAfterConfirm.asReadonly()

  readonly saleForm = form(this.saleFormValue, SaleFormDefinition.saleFormSchema)

  readonly loadSession = (session: SaleSession) => {
    // session.saleRefunds = []
    this.awaitingFreshFormAfterPrint.set(false)
    this._autoPrintAfterConfirm.set(false)
    this._saleSession.set(session)
    this.saleForm().reset(SaleFormDefinition.convertToFormModel(session))
    this.saleActivityService.refreshIfLoaded(session.id)
  }

  readonly loadConfirmedSession = (session: SaleSession) => {
    this.loadSession(session)
    this.awaitingFreshFormAfterPrint.set(true)
    this._autoPrintAfterConfirm.set(true)
  }

  readonly markAutoPrinted = () => this._autoPrintAfterConfirm.set(false)

  readonly startFreshFormAfterPrint = () => {
    if (this.awaitingFreshFormAfterPrint()) {
      this.loadSession(defaultSaleSession())
    }
  }

  updateLineQuantity(line: SaleLineFormDefinition.SaleLineFormModel, newQuantity: number) {
    this.saleFormValue.update(saleForm => {
      const saleLines = saleForm.saleLines.map(saleLine => {
        if (saleLine.identity === line.identity) {
          return {...saleLine, quantity: newQuantity}
        }
        return saleLine
      })
      return {...saleForm, saleLines}
    })
  }

  sendLineRequest(change: SaleLineRequestChange = {}) {
    const {newProduct, removedIdentity} = change
    this.saleSessionService.updateSaleLines(
      {
        additions: this.getLinesToAdd(newProduct),
        updates: this.getLinesToUpdate(),
        removals: removedIdentity ? [removedIdentity] : []
      },
      {onSuccess: this.loadSession}
    )
  }

  private getLinesToAdd(newProduct?: ProductWithAvailability): SaleSessionLineAddRequest[] {
    if (newProduct) {
      return [{locationProductId: newProduct.id, quantity: 1}]
    }
    return []
  }

  private getLinesToUpdate(): SaleSessionLineUpdateRequest[] {
    return this.saleLines()
      .filter(SaleLineFormDefinition.hasChanged)
      .map(saleLine => {
        return {
          identity: saleLine.identity,
          unitId: saleLine.unitId,
          quantity: saleLine.quantity,
          unitPriceOverride: saleLine.unitPriceOverride !== saleLine.snapshotUnitPriceOverride ? saleLine.unitPriceOverride : null
        }
      })
  }
}
