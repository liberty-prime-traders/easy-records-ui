import {computed, Injectable} from '@angular/core'
import {BaseService} from '../../../util/base-api/base.service'
import {PaymentOption} from './payment-option.model.'
import {PaymentOptionStore} from './payment-option.store'

@Injectable({providedIn: 'root'})
export class PaymentOptionService extends BaseService<PaymentOption> {

  readonly acceptedAtPointOfSale = computed(() => this.selectAll()
    .filter(paymentOption => paymentOption.acceptedAtPointOfSale === true)
  )

  constructor(protected override readonly store: PaymentOptionStore) {
    super(store)
  }
}
