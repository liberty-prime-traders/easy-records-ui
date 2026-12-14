import {CurrencyPipe, NgClass} from '@angular/common'
import {HttpErrorResponse} from '@angular/common/http'
import {Component, computed, effect, inject, signal, untracked, viewChild} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {EntityId} from '@ngrx/signals/entities'
import {MessageService, SortMeta} from 'primeng/api'
import {AutoCompleteModule} from 'primeng/autocomplete'
import {ButtonDirective} from 'primeng/button'
import {InputNumber} from 'primeng/inputnumber'
import {Select} from 'primeng/select'
import {TableModule} from 'primeng/table'
import {ProductForPurchase} from '../../../../../../api/location-level/retail/product-lookup/product-for-purchase.model'
import {RefusedBarcode} from '../../../../../../api/location-level/retail/product-lookup/refused-barcode.model'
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
import {parseError} from '../../../../../../utils/errors'
import {ProductLabelPipe} from '../../../../../../utils/pipes/product-label.pipe'
import {RoundNumbersPipe} from '../../../../../../utils/pipes/round-numbers.pipe'
import {SequentialIdGenerator} from '../../../../../../utils/services/sequential-id-generator'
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
import {PurchaseFormContext} from '../form-utils/purchase-form-context'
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
    ProductLabelPipe,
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
    UnitCurrencyPipe,
    UnitCurrencyPipe,
    UnitConversionDescriptorPipe,
    ...LOCATION_PRODUCT_LOOKUP,
    EmptyRowComponent,
    RoundNumbersPipe
  ]
})
export class PurchaseLinesComponent {

  private readonly purchaseFormContext = inject(PurchaseFormContext)
  private readonly purchaseService = inject(PurchaseService)
  private readonly unitConversionGraphService = inject(UnitConversionGraphService)
  private readonly sequentialIdGenerator = inject(SequentialIdGenerator)
  private readonly purchaseBarcodeScanService = inject(PurchaseBarcodeScanService)
  private readonly moduleService = inject(ModuleService)
  protected readonly barcodeScanningGranted = computed(() => this.moduleService.has(Module.BARCODE_SCANNING))
  private readonly messageService = inject(MessageService)

  private readonly scannedProductLoading = this.purchaseBarcodeScanService.selectLoading
  private readonly heldScans = signal<string[]>([])
  // Without this pause, a lookup that keeps failing would resend in a loop
  private readonly sendingPausedAfterFailure = signal(false)
  private readonly scannedBarcodeRegistration = viewChild(ScannedBarcodeRegistrationComponent)
  readonly registrationIsOpen = computed(() => this.scannedBarcodeRegistration()?.isOpen() ?? false)

  private readonly sendHeldScansWhenIdle = effect(() => {
    if (this.heldScans().length && !this.sendingPausedAfterFailure() && !this.scannedProductLoading()) {
      untracked(() => this.sendHeldScans())
    }
  })

  readonly compactLayout = FormFieldLayout.COMPACT
  readonly unitConversionGraphIsLoading = this.unitConversionGraphService.isLoading
  readonly purchaseLinesFieldTree = this.purchaseFormContext.purchaseForm.purchaseLines
  readonly isOrderedOrPartiallyDelivered = this.purchaseFormContext.isOrderedOrPartiallyDelivered
  readonly isDraftOrNew = this.purchaseFormContext.isDraftOrNew
  readonly editingRowKeys = this.purchaseFormContext.keysForLinesBeingEdited
  private readonly linesBeingEdited = new Map<EntityId, PurchaseLineModel>()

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
    this.editingRowKeys.update(keys => ({...keys, [line.referenceNumber]: true}))
    this.linesBeingEdited.set(line.referenceNumber, {...line})
  }

  completeEditingLine(line: PurchaseLineModel) {
    if(this.isOrderedOrPartiallyDelivered()) {
      this.cancelLine(line)

    } else {
      this.replaceLine(PurchaseLineFormDefinition.withQuantitiesRecalculated(line))
      this.removeLineFromEditing(line)
    }
  }

  private replaceLine(replacementLine: PurchaseLineModel) {
    this.purchaseLinesFieldTree().value.update(lines =>
      lines.map(l => l.referenceNumber === replacementLine.referenceNumber ? replacementLine : l)
    )
    this.purchaseLinesFieldTree().markAsDirty()
  }

  private removeLineFromEditing(line: PurchaseLineModel) {
    this.editingRowKeys.update(keys => {
      const {[line.referenceNumber]: _, ...rest} = keys
      return rest
    })
    this.linesBeingEdited.delete(line.referenceNumber)
  }

  addPurchaseLine(product: ProductForPurchase) {
    const productAlreadyAdded = this.purchaseLinesArray().some(
      line => line.referenceNumber === product?.referenceNumber
    )
    if (product && !productAlreadyAdded) {
      const gridPriority = this.sequentialIdGenerator.next()
      const newLine: PurchaseLineModel = PurchaseLineFormDefinition.createFromProduct(product, gridPriority)
      this.purchaseLinesFieldTree().value.update(lines => [...lines, newLine])
      this.purchaseLinesFieldTree().markAsDirty()
      this.editingRowKeys.update(keys => ({...keys, [newLine.referenceNumber]: true}))
    }
  }

  holdScan(barcodeValue: string) {
    this.sendingPausedAfterFailure.set(false)
    this.heldScans.update(heldScans => [...heldScans, normalizeScannedBarcode(barcodeValue)])
  }

  registerScannedBarcode(productForPurchase: ProductForPurchase) {
    const scanCount = this.scannedBarcodeRegistration()?.register(productForPurchase.orgProductId) ?? 0
    if (scanCount > 0) {
      this.addOrIncrementPurchaseLine(productForPurchase, scanCount)
    }
  }

  private sendHeldScans() {
    const sentBarcodeValues = barcodesWithinOneRequest(this.heldScans())
    this.heldScans.update(heldScans => heldScans.slice(sentBarcodeValues.length))
    this.purchaseBarcodeScanService.findScannedProducts(sentBarcodeValues, {
      onSuccess: purchaseBarcodeScans => this.applyScans(sentBarcodeValues, purchaseBarcodeScans),
      onFail: httpErrorResponse => this.holdForRetry(sentBarcodeValues, httpErrorResponse)
    })
  }

  // The server answers each distinct barcode once, so a barcode scanned twice is counted from what was sent
  private applyScans(sentBarcodeValues: string[], purchaseBarcodeScans: PurchaseBarcodeScans) {
    const productsByBarcodeValue = new Map(purchaseBarcodeScans.foundProducts.map(scannedProduct =>
      [scannedProduct.barcodeValue, scannedProduct.productForPurchase]
    ))
    sentBarcodeValues.forEach(barcodeValue => {
      const productForPurchase = productsByBarcodeValue.get(barcodeValue)
      if (productForPurchase) {
        this.addOrIncrementPurchaseLine(productForPurchase)
      }
    })
    const unregisteredBarcodeScans = unregisteredBarcodeScansOf(purchaseBarcodeScans.refusedBarcodes, sentBarcodeValues)
    if (unregisteredBarcodeScans.length > 0) {
      this.scannedBarcodeRegistration()?.offer(unregisteredBarcodeScans)
    }
    purchaseBarcodeScans.refusedBarcodes
      .filter(refusedBarcode => !refusedBarcode.canRegisterBarcode)
      .forEach(refusedBarcode => this.reportRefusedScan(refusedBarcode))
  }

  addOrIncrementPurchaseLine(productForPurchase: ProductForPurchase, quantity = 1) {
    const existingLine = this.purchaseLinesArray().find(line => line.locationProductId === productForPurchase.id)
    if (existingLine) {
      const incrementedLine = {...existingLine, quantityOrdered: existingLine.quantityOrdered + quantity}
      this.replaceLine(PurchaseLineFormDefinition.withQuantitiesRecalculated(incrementedLine))
    } else {
      this.addPurchaseLine(productForPurchase)
      if (quantity > 1) {
        this.addOrIncrementPurchaseLine(productForPurchase, quantity - 1)
      }
    }
  }

  removeLine(line: PurchaseLineModel) {
    this.removeLineFromEditing(line)
    this.purchaseFormContext.removeLine(line.referenceNumber)
  }

  private reportRefusedScan(refusedBarcode: RefusedBarcode) {
    this.messageService.add({
      severity: 'error',
      summary: `Barcode ${refusedBarcode.barcodeValue} was not added`,
      detail: refusedBarcode.refusalMessage
    })
  }

  private holdForRetry(sentBarcodeValues: string[], httpErrorResponse: HttpErrorResponse) {
    this.heldScans.update(heldScans => [...sentBarcodeValues, ...heldScans])
    this.sendingPausedAfterFailure.set(true)
    this.messageService.add({
      severity: 'error',
      summary: 'Scanned barcodes are waiting',
      detail: `${parseError(httpErrorResponse).join(' ')} They are looked up again with the next scan.`
    })
  }

  clearCanceledQuantity(line: PurchaseLineModel) {
    line.quantityCanceled = 0
  }

  cancelLine(editedLine: PurchaseLineModel) {
    const payload = this.purchaseFormContext.getSavableFormValue()
    const originalLine = this.linesBeingEdited.get(editedLine.referenceNumber)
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
