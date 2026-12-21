import {CurrencyPipe, NgClass} from '@angular/common'
import {HttpErrorResponse} from '@angular/common/http'
import {Component, computed, effect, inject, signal, untracked, viewChild} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {FormsModule} from '@angular/forms'
import {EntityId} from '@ngrx/signals/entities'
import {MessageService, SortMeta} from 'primeng/api'
import {AutoCompleteModule} from 'primeng/autocomplete'
import {ButtonDirective} from 'primeng/button'
import {InputNumber} from 'primeng/inputnumber'
import {Select} from 'primeng/select'
import {TableModule} from 'primeng/table'
import {ProductForPurchase} from '../../../../../../api/location-level/retail/product-lookup/product-for-purchase.model'
import {
  PurchaseBarcodeScans
} from '../../../../../../api/location-level/retail/product-lookup/purchase-barcode-scans.model'
import {
  PurchaseBarcodeScanService
} from '../../../../../../api/location-level/retail/product-lookup/purchase-barcode-scan.service'
import {PurchaseLineCancelDto} from '../../../../../../api/location-level/retail/purchase/purchase.model'
import {PurchaseService} from '../../../../../../api/location-level/retail/purchase/purchase.service'
import {
  AlternativeUnitsFinderPipe
} from '../../../../../../api/organization-level/retail/unit-conversion/pipes/alternative-units-finder.pipe'
import {
  UnitDescriptionPipe
} from '../../../../../../api/organization-level/retail/unit-conversion/pipes/unit-description.pipe'
import {
  ConversionContextPipe,
  UnitConversionDescriptorPipe,
  UnitConvertPipe,
  UnitCurrencyPipe,
  UnitFactorResolver
} from '../../../../../../api/organization-level/retail/unit-conversion/pipes/unit-convert.pipe'
import {
  UnitConversionGraphService
} from '../../../../../../api/organization-level/retail/unit-conversion/unit-conversion-graph.service'
import {RoundNumbersPipe} from '../../../../../../utils/pipes/round-numbers.pipe'
import {parseError} from '../../../../../../utils/errors'
import {
  barcodesWithinOneRequest,
  normalizeScannedBarcode,
  unregisteredBarcodeScansOf
} from '../../../../../reusable/barcode-scan/scanned-barcodes'
import {EmptyRowComponent} from '../../../../../reusable/empty-row/empty-row.component'
import {FormFieldLayout} from '../../../../../reusable/form-field/form-field-layout'
import {
  ScannedBarcodeRegistrationComponent
} from '../../../location-product-lookup/scanned-barcode-registration/scanned-barcode-registration.component'
import {LOCATION_PRODUCT_LOOKUP} from '../../../location-product-lookup/location-product-lookup-providers.directive'
import {PurchaseFormContext, RefusedScanBatch} from '../form-utils/purchase-form-context'
import {PurchaseLineFormDefinition} from '../form-utils/purchase-line-form.definition'
import PurchaseLineModel = PurchaseLineFormDefinition.PurchaseLineModel
import {Module} from '../../../../../../api/platform-level/organization/module.enum'
import {ModuleService} from '../../../../../../utils/access/module.service'

@Component({
  selector: 'esr-purchase-lines',
  templateUrl: 'purchase-lines.component.html',
  imports: [
    TableModule,
    AutoCompleteModule,
    FormsModule,
    CurrencyPipe,
    InputNumber,
    ButtonDirective,
    Select,
    NgClass,
    AlternativeUnitsFinderPipe,
    UnitDescriptionPipe,
    UnitConvertPipe,
    UnitCurrencyPipe,
    UnitConversionDescriptorPipe,
    ConversionContextPipe,
    UnitFactorResolver,
    ...LOCATION_PRODUCT_LOOKUP,
    EmptyRowComponent,
    RoundNumbersPipe
  ]
})
export class PurchaseLinesComponent {

  private readonly purchaseFormContext = inject(PurchaseFormContext)
  private readonly purchaseService = inject(PurchaseService)
  private readonly purchaseBarcodeScanService = inject(PurchaseBarcodeScanService)
  private readonly unitConversionGraphService = inject(UnitConversionGraphService)
  private readonly moduleService = inject(ModuleService)
  protected readonly barcodeScanningGranted = computed(() => this.moduleService.has(Module.BARCODE_SCANNING))
  private readonly messageService = inject(MessageService)

  private readonly scannedProductLoading = this.purchaseBarcodeScanService.selectLoading
  private readonly legacyHeldScans = signal<string[]>([])
  private readonly legacySendingPausedAfterFailure = signal(false)
  private readonly sendLegacyHeldScansWhenIdle = effect(() => {
    if (!this.purchaseFormContext.isSessionMode()
      && this.legacyHeldScans().length > 0
      && !this.legacySendingPausedAfterFailure()
      && !this.scannedProductLoading()) {
      untracked(() => this.sendLegacyHeldScans())
    }
  })

  private readonly scannedBarcodeRegistration = viewChild(ScannedBarcodeRegistrationComponent)
  readonly registrationIsOpen = computed(() => this.scannedBarcodeRegistration()?.isOpen() ?? false)

  private readonly listenToRefusedScanBatches = this.purchaseFormContext.refusedScanBatches
    .pipe(takeUntilDestroyed())
    .subscribe(refusedScanBatch => this.reportRefusedScans(refusedScanBatch))

  readonly compactLayout = FormFieldLayout.COMPACT
  readonly unitConversionGraphIsLoading = this.unitConversionGraphService.isLoading
  readonly purchaseLinesFieldTree = this.purchaseFormContext.purchaseForm.purchaseLines
  readonly isOrderedOrPartiallyDelivered = this.purchaseFormContext.isOrderedOrPartiallyDelivered
  readonly isDraftOrNew = this.purchaseFormContext.isDraftOrNew
  readonly hasSavedPurchaseDetails = this.purchaseFormContext.hasSavedPurchaseDetails
  readonly canAddLines = this.purchaseFormContext.canAddLines
  readonly editingRowKeys = this.purchaseFormContext.keysForLinesBeingEdited
  private readonly linesBeingEdited = new Map<string, PurchaseLineModel>()

  readonly purchaseLinesArray = computed(() =>
    this.unitConversionGraphIsLoading() ? [] : this.purchaseFormContext.purchaseLinesArray()
  )

  readonly selectedProductIds = computed(() =>
    this.purchaseLinesArray().map(l => l.locationProductId)
  )

  readonly emptyPurchaseLinesMessage = computed(() =>
    this.unitConversionGraphIsLoading() ? 'Loading ...' : 'No purchase lines added yet.'
  )

  readonly linesMultiSort: SortMeta[] = [
    {field: 'gridPriority', order: -1},
    {field: 'productGroupName', order: 1},
    {field: 'productName', order: 1},
    {field: 'referenceNumber', order: 1}
  ]

  initializeEditingLine(line: PurchaseLineModel) {
    this.editingRowKeys.update(keys => ({...keys, [line.rowKey]: true}))
    this.linesBeingEdited.set(line.rowKey, {...line})
  }

  completeEditingLine(line: PurchaseLineModel) {
    if (this.hasSavedPurchaseDetails() && this.isOrderedOrPartiallyDelivered()) {
      this.cancelLine(line)
    } else {
      this.removeLineFromEditing(line)
      this.purchaseFormContext.updatePurchaseLine(line)
    }
  }

  private removeLineFromEditing(line: PurchaseLineModel) {
    this.editingRowKeys.update(keys => {
      const {[line.rowKey]: _, ...rest} = keys
      return rest
    })
    this.linesBeingEdited.delete(line.rowKey)
  }

  addPurchaseLine(product: ProductForPurchase) {
    if (product) {
      this.purchaseFormContext.addProductOrIncrementLine(product)
    }
  }

  holdScan(barcodeValue: string) {
    if (this.purchaseFormContext.isSessionMode()) {
      this.purchaseFormContext.holdScan(barcodeValue)
      return
    }
    this.legacySendingPausedAfterFailure.set(false)
    this.legacyHeldScans.update(heldScans => [...heldScans, normalizeScannedBarcode(barcodeValue)])
  }

  private sendLegacyHeldScans() {
    const sentBarcodeValues = barcodesWithinOneRequest(this.legacyHeldScans())
    this.legacyHeldScans.update(heldScans => heldScans.slice(sentBarcodeValues.length))
    this.purchaseBarcodeScanService.findScannedProducts(sentBarcodeValues, {
      onSuccess: scans => this.applyLegacyScans(sentBarcodeValues, scans),
      onFail: error => this.holdLegacyForRetry(sentBarcodeValues, error)
    })
  }

  private applyLegacyScans(sentBarcodeValues: string[], scans: PurchaseBarcodeScans) {
    const productsByBarcodeValue = new Map(scans.foundProducts.map(scannedProduct =>
      [scannedProduct.barcodeValue, scannedProduct.productForPurchase]
    ))
    sentBarcodeValues.forEach(barcodeValue => {
      const productForPurchase = productsByBarcodeValue.get(barcodeValue)
      if (productForPurchase) {
        this.purchaseFormContext.addProductOrIncrementLine(productForPurchase)
      }
    })
    this.reportRefusedScans({refusedBarcodes: scans.refusedBarcodes, sentBarcodeValues})
  }

  private holdLegacyForRetry(sentBarcodeValues: string[], error: HttpErrorResponse) {
    this.legacyHeldScans.update(heldScans => [...sentBarcodeValues, ...heldScans])
    this.legacySendingPausedAfterFailure.set(true)
    this.messageService.add({
      severity: 'error',
      summary: 'Scanned barcodes are waiting',
      detail: `${parseError(error).join(' ')} They are looked up again with the next scan.`
    })
  }

  registerScannedBarcode(productForPurchase: ProductForPurchase) {
    const scanCount = this.scannedBarcodeRegistration()?.register(productForPurchase.orgProductId) ?? 0
    if (scanCount > 0) {
      this.purchaseFormContext.addProductOrIncrementLine(productForPurchase, scanCount)
    }
  }

  private reportRefusedScans({refusedBarcodes, sentBarcodeValues}: RefusedScanBatch) {
    const unregisteredBarcodeScans = unregisteredBarcodeScansOf(refusedBarcodes, sentBarcodeValues)
    if (unregisteredBarcodeScans.length > 0) {
      this.scannedBarcodeRegistration()?.offer(unregisteredBarcodeScans)
    }
    refusedBarcodes
      .filter(refusedBarcode => !refusedBarcode.canRegisterBarcode)
      .forEach(refusedBarcode => this.messageService.add({
        severity: 'error',
        summary: `Barcode ${refusedBarcode.barcodeValue} was not added`,
        detail: refusedBarcode.refusalMessage
      }))
  }

  removeLine(line: PurchaseLineModel) {
    this.removeLineFromEditing(line)
    this.purchaseFormContext.removePurchaseLine(line)
  }

  clearCanceledQuantity(line: PurchaseLineModel) {
    line.quantityCanceled = 0
  }

  cancelLine(editedLine: PurchaseLineModel) {
    const payload = this.purchaseFormContext.getSavableFormValue()
    const originalLine = this.linesBeingEdited.get(editedLine.rowKey)
    const cancellationUnchanged = originalLine?.quantityCanceled === editedLine.quantityCanceled
      && originalLine?.cancelUnitId === editedLine.cancelUnitId
    if (cancellationUnchanged) {
      this.removeLineFromEditing(editedLine)
      return
    }
    const lines: PurchaseLineCancelDto[] = [editedLine]
      .filter(line => line.quantityCanceled && line.quantityCanceled > 0)
      .map(line => ({
        purchaseLineId: line.id,
        quantityCanceled: line.quantityCanceled,
        unitId: line.cancelUnitId
      }))

    if (payload.id && lines.length > 0) {
      this.purchaseService.cancelLines(
        payload.id as EntityId,
        lines,
        {onSuccess: (updatedPurchase) => {this.purchaseFormContext.initializeForm(updatedPurchase)}}
      )
    }
  }
}
