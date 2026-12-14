import {computed, effect, inject, Injectable, signal, untracked} from '@angular/core'
import {form} from '@angular/forms/signals'
import {Subject} from 'rxjs'
import {ApiCallbacks} from '../../../../../api/util/base-api/api-callbacks'
import {SaleActivityService} from '../../../../../api/location-level/retail/sale_activity/sale-activity.service'
import {ProductForSale} from '../../../../../api/location-level/retail/product-lookup/product-for-sale.model'
import {RefusedBarcode} from '../../../../../api/location-level/retail/product-lookup/refused-barcode.model'
import {defaultSaleSession} from '../../../../../api/location-level/retail/sale_session/sale-session-default.value'
import {
  SaleSessionLineAddRequest,
  SaleSessionLineUpdateRequest
} from '../../../../../api/location-level/retail/sale_session/sale-session-requests.model'
import {SaleSession, SessionIdentity} from '../../../../../api/location-level/retail/sale_session/sale-session.model'
import {SaleSessionService} from '../../../../../api/location-level/retail/sale_session/sale-session.service'
import {barcodesWithinOneRequest, normalizeScannedBarcode} from '../../../../reusable/barcode-scan/scanned-barcodes'
import {SaleFormDefinition} from './sale-form.definition'
import {SaleLineFormDefinition} from './sale-line-form.definition'

export interface RefusedScanBatch {
  refusedBarcodes: RefusedBarcode[]
  sentBarcodeValues: string[]
}

interface ScanBatch {
  scanBatchId: string
  barcodeValues: string[]
}

export interface SaleLineRequestChange {
  newProduct?: ProductForSale
  newProductQuantity?: number
  removedIdentity?: SessionIdentity
  scanBatch?: ScanBatch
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

  // Set when a sale is confirmed, so printing its receipt starts a fresh sale; reprinting a sale opened any other way
  // leaves it on screen
  private readonly awaitingFreshFormAfterPrint = signal(false)

  private readonly _autoPrintAfterConfirm = signal(false)
  readonly autoPrintAfterConfirm = this._autoPrintAfterConfirm.asReadonly()

  readonly saleForm = form(this.saleFormValue, SaleFormDefinition.saleFormSchema)

  private readonly heldScans = signal<string[]>([])
  private readonly scanBatchAwaitingRetry = signal<ScanBatch | null>(null)
  private readonly sendingPausedAfterFailure = signal(false)
  private readonly refusedScanBatchEmitter = new Subject<RefusedScanBatch>()
  readonly refusedScanBatches = this.refusedScanBatchEmitter.asObservable()

  private readonly sendHeldScansWhenIdle = effect(() => {
    const hasScansToSend = this.heldScans().length > 0 || this.scanBatchAwaitingRetry() !== null
    if (hasScansToSend && !this.sendingPausedAfterFailure() && !this.saleSessionService.selectLoading()) {
      untracked(() => this.sendHeldScans())
    }
  })

  readonly loadSession = (session: SaleSession) => {
    if (session.id !== this.saleSession().id) {
      this.heldScans.set([])
      this.scanBatchAwaitingRetry.set(null)
    }
    this.sendingPausedAfterFailure.set(false)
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

  sendLineRequest(change: SaleLineRequestChange = {}, callbacks: ApiCallbacks<SaleSession> = {}) {
    const {newProduct, newProductQuantity, removedIdentity, scanBatch} = change
    this.saleSessionService.updateSaleLines(
      {
        additions: this.getLinesToAdd(newProduct, newProductQuantity),
        updates: this.getLinesToUpdate(),
        removals: removedIdentity ? [removedIdentity] : [],
        barcodesToAddOrIncrement: scanBatch?.barcodeValues,
        scanBatchId: scanBatch?.scanBatchId
      },
      {
        onSuccess: session => {
          this.loadSession(session)
          callbacks.onSuccess?.(session)
        },
        onFail: callbacks.onFail
      }
    )
  }

  holdScan(barcodeValue: string) {
    this.sendingPausedAfterFailure.set(false)
    this.heldScans.update(heldScans => [...heldScans, normalizeScannedBarcode(barcodeValue)])
  }

  private sendHeldScans() {
    const scanBatch = this.scanBatchAwaitingRetry() ?? this.takeNextScanBatch()
    this.scanBatchAwaitingRetry.set(null)
    this.sendLineRequest({scanBatch}, {
      onSuccess: session => this.emitRefusedScansOf(session, scanBatch.barcodeValues),
      onFail: () => this.holdForRetry(scanBatch)
    })
  }

  private takeNextScanBatch(): ScanBatch {
    const barcodeValues = barcodesWithinOneRequest(this.heldScans())
    this.heldScans.update(heldScans => heldScans.slice(barcodeValues.length))
    return {scanBatchId: crypto.randomUUID(), barcodeValues}
  }

  private emitRefusedScansOf(session: SaleSession, sentBarcodeValues: string[]) {
    const refusedBarcodes = session.refusedBarcodes ?? []
    if (refusedBarcodes.length > 0) {
      this.refusedScanBatchEmitter.next({refusedBarcodes, sentBarcodeValues})
    }
  }

  // A failed batch may still have applied, so it is resent alone under its own id, which the server applies once
  private holdForRetry(scanBatch: ScanBatch) {
    this.scanBatchAwaitingRetry.set(scanBatch)
    this.sendingPausedAfterFailure.set(true)
  }

  addProductOrIncrementLine(productForSale: ProductForSale, quantity = 1) {
    const existingLine = this.saleLines().find(saleLine => saleLine.locationProductId === productForSale.id)
    if (existingLine) {
      this.updateLineQuantity(existingLine, existingLine.quantity + quantity)
      this.sendLineRequest()
    } else {
      this.sendLineRequest({newProduct: productForSale, newProductQuantity: quantity})
    }
  }

  private getLinesToAdd(newProduct?: ProductForSale, newProductQuantity = 1): SaleSessionLineAddRequest[] {
    if (newProduct) {
      return [{locationProductId: newProduct.id, quantity: newProductQuantity}]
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
