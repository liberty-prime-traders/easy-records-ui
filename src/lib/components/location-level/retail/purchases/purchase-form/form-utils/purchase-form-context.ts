import {computed, effect, inject, Injectable, signal, untracked} from '@angular/core'
import {apply, form} from '@angular/forms/signals'
import {Subject} from 'rxjs'
import {ApiCallbacks} from '../../../../../../api/util/base-api/api-callbacks'
import {ProductForPurchase} from '../../../../../../api/location-level/retail/product-lookup/product-for-purchase.model'
import {RefusedBarcode} from '../../../../../../api/location-level/retail/product-lookup/refused-barcode.model'
import {PurchaseStatus} from '../../../../../../api/location-level/retail/purchase/purchase-status.enum'
import {Purchase} from '../../../../../../api/location-level/retail/purchase/purchase.model'
import {PurchaseActivityService} from '../../../../../../api/location-level/retail/purchase_activity/purchase-activity.service'
import {defaultPurchaseSession} from '../../../../../../api/location-level/retail/purchase_session/purchase-session-default.value'
import {
  PurchaseSessionHeaderUpdateRequest,
  PurchaseSessionLineAddRequest,
  PurchaseSessionLineRequest,
  PurchaseSessionLineUpdateRequest
} from '../../../../../../api/location-level/retail/purchase_session/purchase-session-requests.model'
import {PurchaseSession} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.model'
import {PurchaseSessionService} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {SessionIdentity} from '../../../../../../api/location-level/retail/sale_session/sale-session.model'
import {ZonedDatesService} from '../../../../../../utils/services/zoned-dates.service'
import {barcodesWithinOneRequest, normalizeScannedBarcode} from '../../../../../reusable/barcode-scan/scanned-barcodes'
import {PurchaseFormDefinition} from './purchase-form.definition'
import {PurchaseGeneralFieldsFormDefinition} from './purchase-general-fields-form.definition'
import {PurchaseLineFormDefinition} from './purchase-line-form.definition'

export interface RefusedScanBatch {
  refusedBarcodes: RefusedBarcode[]
  sentBarcodeValues: string[]
}

interface ScanBatch {
  scanBatchId: string
  barcodeValues: string[]
}

export interface PurchaseLineRequestChange {
  newProduct?: ProductForPurchase
  newProductQuantity?: number
  removedIdentity?: SessionIdentity
  scanBatch?: ScanBatch
}

const identityKey = (identity: SessionIdentity): string =>
  identity.id != null ? `id:${identity.id}` : `transient:${identity.transientId ?? ''}`

@Injectable()
export class PurchaseFormContext {

  private readonly zonedDatesService = inject(ZonedDatesService)
  private readonly purchaseSessionService = inject(PurchaseSessionService)
  private readonly purchaseActivityService = inject(PurchaseActivityService)

  private readonly originalPurchase = signal<Purchase | null>(null)
  private readonly _purchaseSession = signal<PurchaseSession>(defaultPurchaseSession())
  private readonly sessionFlowActive = signal(false)
  readonly purchaseSession = this._purchaseSession.asReadonly()
  readonly formIsVisible = signal(false)

  private readonly purchaseFormValue = signal(PurchaseFormDefinition.createDefaultPurchaseFormModel())

  readonly purchaseForm = form(this.purchaseFormValue, s => {
    apply(s.generalFields, PurchaseGeneralFieldsFormDefinition.purchaseGeneralFieldsFormSchema)
  })

  readonly purchaseLinesArray = computed(() => this.purchaseForm.purchaseLines().value())
  readonly isSessionMode = computed(() => this.sessionFlowActive())
  readonly purchaseStatus = computed(() =>
    this.originalPurchase()?.purchaseStatus ?? this._purchaseSession().purchaseStatus
  )
  readonly purchaseId = computed(() => this.originalPurchase()?.id ?? this._purchaseSession().purchaseId)
  readonly purchaseReference = computed(() =>
    this.originalPurchase()?.referenceNumber ?? this._purchaseSession().referenceNumber ?? ''
  )
  readonly supplierId = computed(() => {
    const legacy = this.originalPurchase()
    if (legacy) return legacy.supplierId != null ? String(legacy.supplierId) : null
    const sessionSupplierId = this._purchaseSession().header.supplierId
    return sessionSupplierId ? String(sessionSupplierId) : null
  })
  readonly deliveries = computed(() => this.originalPurchase()?.deliveries ?? [])
  readonly hasSavedPurchaseDetails = computed(() => this.originalPurchase() !== null)

  readonly keysForLinesBeingEdited = signal<Record<string, boolean>>({})
  readonly isEditingLines = computed(() => Object.keys(this.keysForLinesBeingEdited()).length > 0)
  private readonly removedLineIds = signal<string[]>([])

  readonly isDraftOrNew = computed(() => {
    const purchaseStatus = this.purchaseStatus()
    return !purchaseStatus || purchaseStatus === PurchaseStatus.DRAFT
  })

  readonly isOrderedOrPartiallyDelivered = computed(() => {
    const purchaseStatus = this.purchaseStatus()
    return purchaseStatus === PurchaseStatus.ORDERED || purchaseStatus === PurchaseStatus.PARTIALLY_DELIVERED
  })

  readonly sessionStarted = computed(() => !!this._purchaseSession().id)
  readonly canAddLines = computed(() =>
    this.isSessionMode()
      ? this.sessionStarted() && this._purchaseSession().uiOptions.canAddLines
      : this.isDraftOrNew()
  )
  readonly canEditLines = computed(() =>
    this.isSessionMode()
      ? this.sessionStarted() && this._purchaseSession().uiOptions.canEditLines
      : this.isDraftOrNew()
  )
  readonly canCopyPurchase = computed(() =>
    this.isSessionMode() && !!this._purchaseSession().purchaseId
  )
  readonly canDiscardUnsavedSession = computed(() =>
    this.isSessionMode() && this.sessionStarted() && !this._purchaseSession().purchaseId
  )
  readonly saveDraftBlockers = computed(() =>
    this.isSessionMode() ? this._purchaseSession().uiOptions.saveDraftBlockers : []
  )
  readonly placeOrderBlockers = computed(() =>
    this.isSessionMode() ? this._purchaseSession().uiOptions.placeOrderBlockers : []
  )

  private readonly heldScans = signal<string[]>([])
  private readonly scanBatchAwaitingRetry = signal<ScanBatch | null>(null)
  private readonly sendingPausedAfterFailure = signal(false)
  private readonly refusedScanBatchEmitter = new Subject<RefusedScanBatch>()
  readonly refusedScanBatches = this.refusedScanBatchEmitter.asObservable()

  private readonly sendHeldScansWhenIdle = effect(() => {
    const hasScansToSend = this.heldScans().length > 0 || this.scanBatchAwaitingRetry() !== null
    if (hasScansToSend && !this.sendingPausedAfterFailure() && !this.purchaseSessionService.selectLoading()) {
      untracked(() => this.sendHeldScans())
    }
  })

  private readonly totalEffect = effect(() => {
    const lines = this.purchaseForm.purchaseLines().value()

    untracked(() => {
      const total = lines.reduce((sum, l) => sum + l.lineTotal, 0)
      this.purchaseForm.generalFields.orderedTotal().value.set(total)
    })
  })

  showForm() {
    this.formIsVisible.set(true)
  }

  initializeForm(purchase: Purchase | null) {
    if (purchase) {
      this.formIsVisible.set(true)
      this.originalPurchase.set(purchase)
      this.sessionFlowActive.set(false)
      this._purchaseSession.set(defaultPurchaseSession())
      this.clearScans()
      this.purchaseActivityService.clear()
      this.purchaseForm().reset(PurchaseFormDefinition.convertToFormModel(purchase, this.zonedDatesService))
      this.clearLineChangesOutsideTheForm()
    }
  }

  loadLegacyPurchase(purchase: Purchase) {
    this.initializeForm(purchase)
  }

  loadSession(session: PurchaseSession) {
    if (session.id !== this._purchaseSession().id) {
      this.clearScans()
    }
    this.sendingPausedAfterFailure.set(false)
    this.formIsVisible.set(true)
    this.originalPurchase.set(null)
    this.sessionFlowActive.set(true)
    this._purchaseSession.set(session)
    this.purchaseForm().reset(PurchaseFormDefinition.convertSessionToFormModel(session, this.zonedDatesService))
    this.clearLineChangesOutsideTheForm()
    if (session.id && session.purchaseStatus === PurchaseStatus.DRAFT) {
      this.purchaseActivityService.refreshIfLoaded(session.id)
    } else {
      this.purchaseActivityService.clear()
    }
  }

  startNewPurchase() {
    this.loadSession(defaultPurchaseSession())
  }

  startLegacyPurchase() {
    this.formIsVisible.set(true)
    this.originalPurchase.set(null)
    this.sessionFlowActive.set(false)
    this._purchaseSession.set(defaultPurchaseSession())
    this.clearScans()
    this.purchaseActivityService.clear()
    this.purchaseForm().reset(PurchaseFormDefinition.createDefaultPurchaseFormModel())
    this.clearLineChangesOutsideTheForm()
  }

  hideForm() {
    this.formIsVisible.set(false)
  }

  resetForm() {
    if (this.isSessionMode()) {
      this.purchaseForm().reset(
        PurchaseFormDefinition.convertSessionToFormModel(this._purchaseSession(), this.zonedDatesService)
      )
    } else {
      this.purchaseForm().reset(
        PurchaseFormDefinition.convertToFormModel(this.originalPurchase(), this.zonedDatesService)
      )
    }
    this.clearLineChangesOutsideTheForm()
  }

  startSessionWithSupplier(supplierId: string) {
    this.purchaseSessionService.startNewSession({supplierId}, {onSuccess: session => this.loadSession(session)})
  }

  updateSessionHeader(headerUpdateRequest: PurchaseSessionHeaderUpdateRequest) {
    this.purchaseSessionService.updateHeader(headerUpdateRequest, {onSuccess: session => this.loadSession(session)})
  }

  sendLineRequest(change: PurchaseLineRequestChange = {}, callbacks: ApiCallbacks<PurchaseSession> = {}) {
    const {newProduct, newProductQuantity, removedIdentity, scanBatch} = change
    const lineRequest: PurchaseSessionLineRequest = {
      additions: this.getLinesToAdd(newProduct, newProductQuantity),
      updates: this.getLinesToUpdate(removedIdentity),
      removals: removedIdentity ? [removedIdentity] : [],
      barcodesToAddOrIncrement: scanBatch?.barcodeValues,
      scanBatchId: scanBatch?.scanBatchId
    }
    this.purchaseSessionService.updatePurchaseLines(lineRequest, {
      onSuccess: session => {
        this.loadSession(session)
        callbacks.onSuccess?.(session)
      },
      onFail: callbacks.onFail
    })
  }

  addProductOrIncrementLine(productForPurchase: ProductForPurchase, quantity = 1) {
    const existingLine = this.purchaseLinesArray()
      .find(line => line.locationProductId === productForPurchase.id)
    if (existingLine) {
      const incrementedLine = PurchaseLineFormDefinition.withQuantitiesRecalculated({
        ...existingLine,
        quantityOrdered: existingLine.quantityOrdered + quantity
      })
      this.replaceLine(incrementedLine)
      if (this.isSessionMode()) {
        this.sendLineRequest()
      }
      return
    }
    if (this.isSessionMode()) {
      this.sendLineRequest({newProduct: productForPurchase, newProductQuantity: quantity})
      return
    }
    const gridPriority = this.purchaseLinesArray()
      .reduce((highest, line) => Math.max(highest, line.gridPriority), 0) + 1
    const newLine = PurchaseLineFormDefinition.withQuantitiesRecalculated({
      ...PurchaseLineFormDefinition.createFromProduct(productForPurchase, gridPriority),
      quantityOrdered: quantity
    })
    this.purchaseForm.purchaseLines().value.update(lines => [...lines, newLine])
    this.purchaseForm.purchaseLines().markAsDirty()
    this.keysForLinesBeingEdited.update(keys => ({...keys, [newLine.rowKey]: true}))
  }

  updatePurchaseLine(line: PurchaseLineFormDefinition.PurchaseLineModel) {
    this.replaceLine(PurchaseLineFormDefinition.withQuantitiesRecalculated(line))
    if (this.isSessionMode()) {
      this.sendLineRequest()
    }
  }

  removePurchaseLine(line: PurchaseLineFormDefinition.PurchaseLineModel) {
    if (this.isSessionMode() && line.identity) {
      this.sendLineRequest({removedIdentity: line.identity})
      return
    }
    this.removeLine(line.rowKey)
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

  private emitRefusedScansOf(session: PurchaseSession, sentBarcodeValues: string[]) {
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

  private getLinesToAdd(newProduct?: ProductForPurchase, newProductQuantity = 1): PurchaseSessionLineAddRequest[] {
    if (!newProduct) return []
    return [{
      locationProductId: newProduct.id,
      userProvidedQuantityOrdered: newProductQuantity,
      unitId: newProduct.baseUnitId,
      unitCost: newProduct.lastPurchasePrice ?? 0
    }]
  }

  private getLinesToUpdate(removedIdentity?: SessionIdentity): PurchaseSessionLineUpdateRequest[] {
    const serverLinesByKey = new Map(
      this._purchaseSession().lines.map(line => [identityKey(line.identity), line])
    )
    const removedKey = removedIdentity ? identityKey(removedIdentity) : null
    return this.purchaseLinesArray()
      .filter(line => !!line.identity)
      .filter(line => !removedKey || identityKey(line.identity!) !== removedKey)
      .filter(line => {
        const serverLine = serverLinesByKey.get(identityKey(line.identity!))
        if (!serverLine) return true
        return serverLine.unitId !== line.unitId
          || serverLine.userProvidedQuantityOrdered !== line.quantityOrdered
          || serverLine.unitCost !== line.unitCost
      })
      .map(line => ({
        identity: line.identity!,
        userProvidedQuantityOrdered: line.quantityOrdered,
        unitId: line.unitId,
        unitCost: line.unitCost
      }))
  }

  private replaceLine(replacementLine: PurchaseLineFormDefinition.PurchaseLineModel) {
    this.purchaseForm.purchaseLines().value.update(lines =>
      lines.map(line => {
        if (replacementLine.identity && line.identity) {
          return identityKey(line.identity) === identityKey(replacementLine.identity) ? replacementLine : line
        }
        return line.rowKey === replacementLine.rowKey ? replacementLine : line
      })
    )
    this.purchaseForm.purchaseLines().markAsDirty()
  }

  private clearScans() {
    this.heldScans.set([])
    this.scanBatchAwaitingRetry.set(null)
    this.sendingPausedAfterFailure.set(false)
  }

  getSavableFormValue(): Partial<Purchase> {
    return PurchaseFormDefinition.convertToBackendModel(
      this.purchaseFormValue(), this.removedLineIds(), this.zonedDatesService
    )
  }

  removeLine(rowKey: string) {
    const removedLine = this.purchaseLinesArray().find(line => line.rowKey === rowKey)
    if (!removedLine) {
      return
    }
    if (removedLine.id) {
      this.removedLineIds.update(lineIds => [...lineIds, removedLine.id])
    }
    this.purchaseForm.purchaseLines().value.update(lines => lines.filter(line => line !== removedLine))
    this.purchaseForm.purchaseLines().markAsDirty()
  }

  private clearLineChangesOutsideTheForm() {
    this.keysForLinesBeingEdited.set({})
    this.removedLineIds.set([])
  }

}
