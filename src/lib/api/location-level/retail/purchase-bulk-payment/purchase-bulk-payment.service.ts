import {Injectable} from '@angular/core'
import {EntityId} from '@ngrx/signals/entities'
import {Subscription} from 'rxjs'
import {LibertyDeclaredTypes} from '../../../../utils/types/liberty-declared-types'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {BaseService} from '../../../util/base-api/base.service'
import {
  PurchaseBulkPaymentCreateRequest,
  PurchaseBulkPaymentLine,
  PurchaseBulkPaymentSearchRequest
} from './purchase-bulk-payment.model'
import {PurchaseBulkPaymentStore} from './purchase-bulk-payment.store'

@Injectable({providedIn: 'root'})
export class PurchaseBulkPaymentService
  extends BaseService<PurchaseBulkPaymentLine, PurchaseBulkPaymentSearchRequest | PurchaseBulkPaymentCreateRequest> {

  static readonly MAXIMUM_LOADED_PURCHASES = 50

  constructor(protected override readonly store: PurchaseBulkPaymentStore) {
    super(store)
  }

  loadPayable(
    purchaseBulkPaymentSearchRequest: PurchaseBulkPaymentSearchRequest,
    callbacks?: ApiCallbacks<PurchaseBulkPaymentLine>
  ): Subscription {
    this.resetStoreAndClearCache()
    return this.postRequest({
      body: purchaseBulkPaymentSearchRequest,
      callbacks,
      config: {urlSuffix: 'bulk-payment/search'}
    })
  }

  recordPayment(
    purchaseBulkPaymentCreateRequest: PurchaseBulkPaymentCreateRequest,
    callbacks?: ApiCallbacks<PurchaseBulkPaymentLine>
  ): Subscription {
    return this.postRequest({
      body: purchaseBulkPaymentCreateRequest,
      callbacks,
      config: {urlSuffix: 'bulk-payment', upsertOnSuccess: true}
    })
  }

  protected override prepareResponse(body: LibertyDeclaredTypes.OrPaginated<PurchaseBulkPaymentLine>, idParam?: EntityId): any {
    const prepared = super.prepareResponse(body, idParam)
    if (!Array.isArray(prepared)) {
      return this.keepEarlierPaymentReference(prepared)
    }
    return prepared.map((line: PurchaseBulkPaymentLine) => this.keepEarlierPaymentReference(line))
  }

  // A save only adds payments, so a row it returns without a new payment still has the one it had before
  private keepEarlierPaymentReference(line: PurchaseBulkPaymentLine): PurchaseBulkPaymentLine {
    const stored = this.selectForId(line.id)
    if (line.supplierPaymentId || !stored?.supplierPaymentId) {
      return line
    }
    return {
      ...line,
      supplierPaymentId: stored.supplierPaymentId,
      paymentReferenceNumber: stored.paymentReferenceNumber
    }
  }

}
