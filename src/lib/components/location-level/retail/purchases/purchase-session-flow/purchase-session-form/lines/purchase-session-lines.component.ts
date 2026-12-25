import {CurrencyPipe} from '@angular/common'
import {Component, computed, inject, viewChild} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {FormsModule} from '@angular/forms'
import {MessageService, SortMeta} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {InputNumber} from 'primeng/inputnumber'
import {Select} from 'primeng/select'
import {TableModule} from 'primeng/table'
import {
  ProductForPurchase
} from '../../../../../../../api/location-level/retail/product-lookup/product-for-purchase.model'
import {
  AlternativeUnitsFinderPipe
} from '../../../../../../../api/organization-level/retail/unit-conversion/pipes/alternative-units-finder.pipe'
import {
  UnitDescriptionPipe
} from '../../../../../../../api/organization-level/retail/unit-conversion/pipes/unit-description.pipe'
import {
  ConversionContextPipe,
  UnitConversionDescriptorPipe,
  UnitConvertPipe,
  UnitCurrencyPipe
} from '../../../../../../../api/organization-level/retail/unit-conversion/pipes/unit-convert.pipe'
import {
  UnitConversionGraphService
} from '../../../../../../../api/organization-level/retail/unit-conversion/unit-conversion-graph.service'
import {Module} from '../../../../../../../api/platform-level/organization/module.enum'
import {ModuleService} from '../../../../../../../utils/access/module.service'
import {
  unregisteredBarcodeScansOf
} from '../../../../../../reusable/barcode-scan/scanned-barcodes'
import {EmptyRowComponent} from '../../../../../../reusable/empty-row/empty-row.component'
import {FormFieldLayout} from '../../../../../../reusable/form-field/form-field-layout'
import {
  LOCATION_PRODUCT_LOOKUP
} from '../../../../location-product-lookup/location-product-lookup-providers.directive'
import {
  ScannedBarcodeRegistrationComponent
} from '../../../../location-product-lookup/scanned-barcode-registration/scanned-barcode-registration.component'
import {PurchaseSessionFormContext, RefusedScanBatch} from '../../form-utils/purchase-session-form-context'
import {PurchaseSessionLineFormDefinition} from '../../form-utils/purchase-session-line-form.definition'
import PurchaseSessionLineModel = PurchaseSessionLineFormDefinition.PurchaseSessionLineModel

@Component({
  selector: 'esr-purchase-session-lines',
  templateUrl: 'purchase-session-lines.component.html',
  imports: [
    TableModule,
    FormsModule,
    CurrencyPipe,
    InputNumber,
    ButtonDirective,
    Select,
    AlternativeUnitsFinderPipe,
    UnitDescriptionPipe,
    UnitConvertPipe,
    UnitCurrencyPipe,
    UnitConversionDescriptorPipe,
    ConversionContextPipe,
    ...LOCATION_PRODUCT_LOOKUP,
    EmptyRowComponent
  ]
})
export class PurchaseSessionLinesComponent {

  private readonly purchaseSessionFormContext = inject(PurchaseSessionFormContext)
  private readonly unitConversionGraphService = inject(UnitConversionGraphService)
  private readonly moduleService = inject(ModuleService)
  private readonly messageService = inject(MessageService)
  protected readonly barcodeScanningGranted = computed(() => this.moduleService.has(Module.BARCODE_SCANNING))

  private readonly scannedBarcodeRegistration = viewChild(ScannedBarcodeRegistrationComponent)
  readonly registrationIsOpen = computed(() => this.scannedBarcodeRegistration()?.isOpen() ?? false)

  private readonly listenToRefusedScanBatches = this.purchaseSessionFormContext.refusedScanBatches
    .pipe(takeUntilDestroyed())
    .subscribe(refusedScanBatch => this.reportRefusedScans(refusedScanBatch))

  readonly compactLayout = FormFieldLayout.COMPACT
  readonly unitConversionGraphIsLoading = this.unitConversionGraphService.isLoading
  readonly editingRowKeys = this.purchaseSessionFormContext.keysForLinesBeingEdited
  readonly canAddLines = this.purchaseSessionFormContext.canAddLines
  readonly canEditLines = this.purchaseSessionFormContext.canEditLines

  readonly purchaseLinesArray = computed(() =>
    this.unitConversionGraphIsLoading() ? [] : this.purchaseSessionFormContext.purchaseLinesArray()
  )

  readonly selectedProductIds = computed(() =>
    this.purchaseLinesArray().map(line => line.locationProductId)
  )

  readonly emptyPurchaseLinesMessage = computed(() =>
    this.unitConversionGraphIsLoading() ? 'Loading ...' : 'No purchase lines added yet.'
  )

  readonly linesMultiSort: SortMeta[] = [
    {field: 'gridPriority', order: -1},
    {field: 'productLabel', order: 1}
  ]

  initializeEditingLine(line: PurchaseSessionLineModel) {
    this.editingRowKeys.update(keys => ({...keys, [line.rowKey]: true}))
  }

  completeEditingLine(line: PurchaseSessionLineModel) {
    this.removeLineFromEditing(line)
    this.purchaseSessionFormContext.updatePurchaseLine(line)
  }

  addPurchaseLine(product: ProductForPurchase) {
    if (product) {
      this.purchaseSessionFormContext.addProductOrIncrementLine(product)
    }
  }

  holdScan(barcodeValue: string) {
    this.purchaseSessionFormContext.holdScan(barcodeValue)
  }

  registerScannedBarcode(productForPurchase: ProductForPurchase) {
    const scanCount = this.scannedBarcodeRegistration()?.register(productForPurchase.orgProductId) ?? 0
    if (scanCount > 0) {
      this.purchaseSessionFormContext.addProductOrIncrementLine(productForPurchase, scanCount)
    }
  }

  removeLine(line: PurchaseSessionLineModel) {
    this.removeLineFromEditing(line)
    this.purchaseSessionFormContext.removePurchaseLine(line)
  }

  private removeLineFromEditing(line: PurchaseSessionLineModel) {
    this.editingRowKeys.update(keys => {
      const {[line.rowKey]: _, ...rest} = keys
      return rest
    })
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
}
