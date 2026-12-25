import {computed, effect, inject, Injectable, signal, untracked} from '@angular/core'
import {apply, form} from '@angular/forms/signals'
import {Subject} from 'rxjs'
import {ProductForPurchase} from '../../../../../../api/location-level/retail/product-lookup/product-for-purchase.model'
import {RefusedBarcode} from '../../../../../../api/location-level/retail/product-lookup/refused-barcode.model'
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
import {ApiCallbacks} from '../../../../../../api/util/base-api/api-callbacks'
import {ZonedDatesService} from '../../../../../../utils/services/zoned-dates.service'
import {barcodesWithinOneRequest, normalizeScannedBarcode} from '../../../../../reusable/barcode-scan/scanned-barcodes'
import {PurchaseSessionFormDefinition} from './purchase-session-form.definition'
import {PurchaseSessionGeneralFieldsFormDefinition} from './purchase-session-general-fields-form.definition'
import {PurchaseSessionLineFormDefinition} from './purchase-session-line-form.definition'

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

@Injectable()
export class PurchaseSessionFormContext {

  private readonly zonedDatesService = inject(ZonedDatesService)
  private readonly purchaseSessionService = inject(PurchaseSessionService)
  private readonly purchaseActivityService = inject(PurchaseActivityService)

  private readonly _purchaseSession = signal<PurchaseSession>(defaultPurchaseSession())
  readonly purchaseSession = this._purchaseSession.asReadonly()
  readonly formIsVisible = signal(false)

  private readonly purchaseFormValue = signal(PurchaseSessionFormDefinition.createDefaultFormModel())

  readonly purchaseForm = form(this.purchaseFormValue, schemaPath => {
    apply(schemaPath.generalFields, PurchaseSessionGeneralFieldsFormDefinition.formSchema)
  })

  readonly purchaseLinesArray = computed(() => this.purchaseForm.purchaseLines().value())
  readonly purchaseId = computed(() => this._purchaseSession().purchaseId)
  readonly purchaseReference = computed(() => this._purchaseSession().referenceNumber ?? '')
  readonly supplierId = computed(() => {
    const sessionSupplierId = this._purchaseSession().header.supplierId
    return sessionSupplierId ? String(sessionSupplierId) : null
  })

  readonly keysForLinesBeingEdited = signal<Record<string, boolean>>({})
  readonly isEditingLines = computed(() => Object.keys(this.keysForLinesBeingEdited()).length > 0)

  readonly sessionStarted = computed(() => !!this._purchaseSession().id)
  readonly canAddLines = computed(() => this.sessionStarted() && this._purchaseSession().uiOptions.canAddLines)
  readonly canEditLines = computed(() => this.sessionStarted() && this._purchaseSession().uiOptions.canEditLines)
  readonly canSaveDraft = computed(() =>
    this.sessionStarted()
    && this._purchaseSession().uiOptions.canSaveDraft
    && this.saveDraftBlockers().length === 0
  )
  readonly canCopyPurchase = computed(() =>
    this.sessionStarted() && this._purchaseSession().uiOptions.canCopyPurchase
  )
  readonly canDiscardUnsavedSession = computed(() => this.sessionStarted() && !this._purchaseSession().purchaseId)
  readonly canChangeSupplier = computed(() => this._purchaseSession().uiOptions.canChangeSupplier)
  readonly saveDraftBlockers = computed(() => this._purchaseSession().uiOptions.saveDraftBlockers)
  readonly placeOrderBlockers = computed(() => this._purchaseSession().uiOptions.placeOrderBlockers)

  private readonly pendingMutationCount = signal(0)
  readonly hasPendingMutations = computed(() => this.pendingMutationCount() > 0)
  private sessionGeneration = 0
  private mutationQueue: Array<() => void> = []
  private mutationRunning = false

  private readonly heldScans = signal<string[]>([])
  private readonly scanBatchAwaitingRetry = signal<ScanBatch | null>(null)
  private readonly sendingPausedAfterFailure = signal(false)
  private readonly refusedScanBatchEmitter = new Subject<RefusedScanBatch>()
  readonly refusedScanBatches = this.refusedScanBatchEmitter.asObservable()

  private readonly sendHeldScansWhenIdle = effect(() => {
    const hasScansToSend = this.heldScans().length > 0 || this.scanBatchAwaitingRetry() !== null
    const canSendScans = hasScansToSend
      && !this.sendingPausedAfterFailure()
      && !this.hasPendingMutations()
      && !this.purchaseSessionService.selectLoading()
    if (canSendScans) {
      untracked(() => this.sendHeldScans())
    }
  })

  private readonly totalEffect = effect(() => {
    const lines = this.purchaseForm.purchaseLines().value()

    untracked(() => {
      const total = lines.reduce((sum, line) => sum + line.lineTotal, 0)
      this.purchaseForm.generalFields.orderedTotal().value.set(total)
    })
  })

  loadSession(session: PurchaseSession) {
    this.sessionGeneration++
    this.mutationQueue = []
    this.mutationRunning = false
    this.pendingMutationCount.set(0)
    if (session.id !== this._purchaseSession().id) {
      this.clearScans()
    }
    this.sendingPausedAfterFailure.set(false)
    this.formIsVisible.set(true)
    this._purchaseSession.set(session)
    this.purchaseForm().reset(PurchaseSessionFormDefinition.convertToFormModel(session, this.zonedDatesService))
    this.clearLineChangesOutsideTheForm()
    this.refreshActivityFor(session)
  }

  applyServerUpdate(session: PurchaseSession) {
    const currentSession = this._purchaseSession()
    if (session.id !== currentSession.id) {
      this.loadSession(session)
      return
    }
    const serverFormModel = PurchaseSessionFormDefinition.convertToFormModel(session, this.zonedDatesService)
    const currentFormModel = this.purchaseForm().value()
    const previousFormModel = PurchaseSessionFormDefinition.convertToFormModel(currentSession, this.zonedDatesService)
    const generalFields = {...serverFormModel.generalFields}
    const pendingHeaderFields: Array<keyof PurchaseSessionGeneralFieldsFormDefinition.PurchaseSessionGeneralFieldsModel> = []

    if (currentFormModel.generalFields.supplierId !== previousFormModel.generalFields.supplierId) {
      generalFields.supplierId = currentFormModel.generalFields.supplierId
      if (generalFields.supplierId !== serverFormModel.generalFields.supplierId) pendingHeaderFields.push('supplierId')
    }
    if (currentFormModel.generalFields.dateOrdered?.getTime() !== previousFormModel.generalFields.dateOrdered?.getTime()) {
      generalFields.dateOrdered = currentFormModel.generalFields.dateOrdered
      if (generalFields.dateOrdered?.getTime() !== serverFormModel.generalFields.dateOrdered?.getTime()) {
        pendingHeaderFields.push('dateOrdered')
      }
    }
    if (currentFormModel.generalFields.orderedById !== previousFormModel.generalFields.orderedById) {
      generalFields.orderedById = currentFormModel.generalFields.orderedById
      if (generalFields.orderedById !== serverFormModel.generalFields.orderedById) pendingHeaderFields.push('orderedById')
    }
    if (currentFormModel.generalFields.notes !== previousFormModel.generalFields.notes) {
      generalFields.notes = currentFormModel.generalFields.notes
      if (generalFields.notes !== serverFormModel.generalFields.notes) pendingHeaderFields.push('notes')
    }

    const currentLinesByRowKey = new Map(currentFormModel.purchaseLines.map(line => [line.rowKey, line]))
    const editingRowKeys = this.keysForLinesBeingEdited()
    const purchaseLines = serverFormModel.purchaseLines.map(serverLine => {
      if (!editingRowKeys[serverLine.rowKey]) return serverLine
      return currentLinesByRowKey.get(serverLine.rowKey) ?? serverLine
    })

    this._purchaseSession.set(session)
    this.purchaseForm().reset({generalFields, purchaseLines})
    pendingHeaderFields.forEach(field => {
      const fieldTree = this.purchaseForm.generalFields[field]()
      fieldTree.markAsDirty()
    })
    if (Object.keys(editingRowKeys).length > 0) {
      this.purchaseForm.purchaseLines().markAsDirty()
    }
    this.refreshActivityFor(session)
  }

  private refreshActivityFor(session: PurchaseSession) {
    if (session.id) {
      this.purchaseActivityService.refreshIfLoaded(session.id)
    } else {
      this.purchaseActivityService.clear()
    }
  }

  hideForm() {
    this.sessionGeneration++
    this.mutationQueue = []
    this.mutationRunning = false
    this.pendingMutationCount.set(0)
    this.formIsVisible.set(false)
  }

  resetForm() {
    this.purchaseForm().reset(
      PurchaseSessionFormDefinition.convertToFormModel(this._purchaseSession(), this.zonedDatesService)
    )
    this.clearLineChangesOutsideTheForm()
  }

  startSessionWithSupplier(supplierId: string) {
    const generation = this.sessionGeneration
    this.enqueueMutation(finish => {
      this.purchaseSessionService.startNewSession({supplierId}, {
        onSuccess: session => {
          try {
            if (this.isCurrent(generation)) this.loadSession(session)
          } finally {
            finish()
          }
        },
        onFail: () => {
          try {
            if (this.isCurrent(generation)) this.resetForm()
          } finally {
            finish()
          }
        }
      })
    })
  }

  updateSessionHeader(headerUpdateRequest: PurchaseSessionHeaderUpdateRequest) {
    const generation = this.sessionGeneration
    const sessionId = this._purchaseSession().id
    this.enqueueMutation(finish => {
      this.purchaseSessionService.updateHeader(headerUpdateRequest, {
        onSuccess: session => {
          try {
            if (this.isCurrent(generation)) this.applyServerUpdate(session)
          } finally {
            finish()
          }
        },
        onFail: () => {
          try {
            if (this.isCurrent(generation)) this.resetForm()
          } finally {
            finish()
          }
        }
      }, sessionId)
    })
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
    const generation = this.sessionGeneration
    const sessionId = this._purchaseSession().id
    this.enqueueMutation(finish => {
      this.purchaseSessionService.updatePurchaseLines(lineRequest, {
        onSuccess: session => {
          try {
            if (!this.isCurrent(generation)) return
            this.applyServerUpdate(session)
            callbacks.onSuccess?.(session)
          } finally {
            finish()
          }
        },
        onFail: error => {
          try {
            if (!this.isCurrent(generation)) return
            this.resetForm()
            callbacks.onFail?.(error)
          } finally {
            finish()
          }
        }
      }, sessionId)
    })
  }

  saveDraft(callbacks: ApiCallbacks<PurchaseSession> = {}) {
    const generation = this.sessionGeneration
    const sessionId = this._purchaseSession().id
    this.enqueueMutation(finish => {
      this.purchaseSessionService.saveAsDraft({
        onSuccess: session => {
          try {
            if (!this.isCurrent(generation)) return
            this.applyServerUpdate(session)
            callbacks.onSuccess?.(session)
          } finally {
            finish()
          }
        },
        onFail: error => {
          try {
            if (this.isCurrent(generation)) callbacks.onFail?.(error)
          } finally {
            finish()
          }
        }
      }, sessionId)
    })
  }

  placeOrder(callbacks: ApiCallbacks<PurchaseSession> = {}) {
    const generation = this.sessionGeneration
    const sessionId = this._purchaseSession().id
    this.enqueueMutation(finish => {
      this.purchaseSessionService.placeOrder({
        onSuccess: session => {
          try {
            if (!this.isCurrent(generation)) return
            callbacks.onSuccess?.(session)
          } finally {
            finish()
          }
        },
        onFail: error => {
          try {
            if (this.isCurrent(generation)) callbacks.onFail?.(error)
          } finally {
            finish()
          }
        }
      }, sessionId)
    })
  }

  addProductOrIncrementLine(productForPurchase: ProductForPurchase, quantity = 1) {
    const existingLine = this.purchaseLinesArray()
      .find(line => line.locationProductId === productForPurchase.id)
    if (existingLine) {
      const incrementedLine = PurchaseSessionLineFormDefinition.withLineTotalRecalculated({
        ...existingLine,
        quantityOrdered: existingLine.quantityOrdered + quantity
      })
      this.replaceLine(incrementedLine)
      this.sendLineRequest()
      return
    }
    this.sendLineRequest({newProduct: productForPurchase, newProductQuantity: quantity})
  }

  updatePurchaseLine(line: PurchaseSessionLineFormDefinition.PurchaseSessionLineModel) {
    this.replaceLine(PurchaseSessionLineFormDefinition.withLineTotalRecalculated(line))
    this.sendLineRequest()
  }

  removePurchaseLine(line: PurchaseSessionLineFormDefinition.PurchaseSessionLineModel) {
    this.sendLineRequest({removedIdentity: line.identity})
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
      this._purchaseSession().lines.map(line => [PurchaseSessionLineFormDefinition.identityKey(line.identity), line])
    )
    const removedKey = removedIdentity ? PurchaseSessionLineFormDefinition.identityKey(removedIdentity) : null
    return this.purchaseLinesArray()
      .filter(line => line.rowKey !== removedKey)
      .filter(line => {
        const serverLine = serverLinesByKey.get(line.rowKey)
        if (!serverLine) return true
        return serverLine.unitId !== line.unitId
          || serverLine.userProvidedQuantityOrdered !== line.quantityOrdered
          || serverLine.unitCost !== line.unitCost
      })
      .map(line => ({
        identity: line.identity,
        userProvidedQuantityOrdered: line.quantityOrdered,
        unitId: line.unitId,
        unitCost: line.unitCost
      }))
  }

  private replaceLine(replacementLine: PurchaseSessionLineFormDefinition.PurchaseSessionLineModel) {
    this.purchaseForm.purchaseLines().value.update(lines =>
      lines.map(line => line.rowKey === replacementLine.rowKey ? replacementLine : line)
    )
    this.purchaseForm.purchaseLines().markAsDirty()
  }

  private clearScans() {
    this.heldScans.set([])
    this.scanBatchAwaitingRetry.set(null)
    this.sendingPausedAfterFailure.set(false)
  }

  private clearLineChangesOutsideTheForm() {
    this.keysForLinesBeingEdited.set({})
  }

  private enqueueMutation(send: (finish: () => void) => void) {
    const generation = this.sessionGeneration
    this.pendingMutationCount.update(count => count + 1)
    this.mutationQueue.push(() => send(() => this.finishMutation(generation)))
    this.startNextMutation()
  }

  private startNextMutation() {
    if (this.mutationRunning) return
    const nextMutation = this.mutationQueue.shift()
    if (!nextMutation) return
    this.mutationRunning = true
    nextMutation()
  }

  private finishMutation(generation: number) {
    if (generation !== this.sessionGeneration) return
    this.pendingMutationCount.update(count => Math.max(0, count - 1))
    this.mutationRunning = false
    this.startNextMutation()
  }

  private isCurrent(generation: number) {
    return generation === this.sessionGeneration && this.formIsVisible()
  }
}
