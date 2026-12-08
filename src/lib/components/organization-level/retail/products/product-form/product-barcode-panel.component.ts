import {DatePipe, I18nSelectPipe} from '@angular/common'
import {Component, computed, effect, inject, input, model, OnInit, signal, untracked} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {EntityId} from '@ngrx/signals/entities'
import {ButtonDirective} from 'primeng/button'
import {InputGroup} from 'primeng/inputgroup'
import {InputGroupAddon} from 'primeng/inputgroupaddon'
import {InputText} from 'primeng/inputtext'
import {Panel} from 'primeng/panel'
import {TableModule} from 'primeng/table'
import {BarcodeType} from '../../../../../api/organization-level/retail/product-barcode/barcode-type.enum'
import {ProductBarcodeService} from '../../../../../api/organization-level/retail/product-barcode/product-barcode.service'
import {BarcodeScanDirective} from '../../../../reusable/barcode-scan/barcode-scan.directive'
import {BarcodeScanIndicatorComponent} from '../../../../reusable/barcode-scan/barcode-scan-indicator.component'
import {EmptyRowComponent} from '../../../../reusable/empty-row/empty-row.component'
import {ErrorSummaryComponent} from '../../../../reusable/error-summary/error-summary.component'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'

interface BarcodeRow {
  key: string
  productBarcodeId?: string
  barcodeValue: string
  barcodeType?: BarcodeType
  createdOn?: string
  endOn?: string | null
}

@Component({
  selector: 'esr-product-barcode-panel',
  templateUrl: 'product-barcode-panel.component.html',
  styles: `
    @keyframes recently-scanned-fade {
      from { background: var(--p-highlight-background); }
      to { background: transparent; }
    }
    tr.recently-scanned { animation: recently-scanned-fade 3s ease-out; }
  `,
  imports: [
    BarcodeScanDirective, BarcodeScanIndicatorComponent,
    ButtonDirective, DatePipe, EmptyRowComponent,
    ErrorSummaryComponent, I18nSelectPipe, InputGroup, InputGroupAddon,
    FormsModule, InputText, LoadingContainerComponent, Panel, TableModule
  ]
})
export class ProductBarcodePanelComponent implements OnInit {

  private readonly productBarcodeService = inject(ProductBarcodeService)

  readonly productId = input<EntityId>()
  readonly stagedBarcodeValues = model<string[]>([])
  readonly draftBarcodeValue = signal('')
  readonly recentlyScannedBarcodeValue = signal<string | undefined>(undefined)
  readonly scanAnnouncement = signal('')

  protected readonly barcodeTypeLabels: Record<BarcodeType, string> = {
    [BarcodeType.EAN_8]: 'EAN-8',
    [BarcodeType.UPC_A]: 'UPC-A',
    [BarcodeType.EAN_13]: 'EAN-13',
    [BarcodeType.GTIN_14]: 'GTIN-14'
  }

  private readonly persistedBarcodes = this.productBarcodeService.selectForGroup(this.productId)

  readonly failureMessages = this.productBarcodeService.selectFailureMessages
  readonly loading = this.productBarcodeService.selectLoading

  ngOnInit() {
    this.productBarcodeService.resetProcessingStatus()
  }

  readonly rows = computed<BarcodeRow[]>(() => {
    if (this.productId()) {
      return this.persistedBarcodes().map(barcode => ({
        key: String(barcode.id),
        productBarcodeId: String(barcode.id),
        barcodeValue: barcode.barcodeValue,
        barcodeType: barcode.barcodeType,
        createdOn: barcode.createdOn,
        endOn: barcode.endOn
      }))
    }
    return this.stagedBarcodeValues().map(barcodeValue => ({key: barcodeValue, barcodeValue}))
  })

  private readonly refetchBarcodesOfProduct = effect(() => {
    const productId = this.productId()
    if (productId) {
      untracked(() => this.productBarcodeService.refetch(productId))
    }
  })

  addBarcode() {
    const barcodeValue = this.draftBarcodeValue().trim()
    if (barcodeValue) {
      this.registerBarcodeValue(barcodeValue, () => this.draftBarcodeValue.set(''))
    }
  }

  addScannedBarcode(barcodeValue: string) {
    this.scanAnnouncement.set(`Scanned ${barcodeValue}`)
    this.registerBarcodeValue(barcodeValue, () => this.showScanFeedback(barcodeValue))
  }

  clearScanFeedback() {
    this.recentlyScannedBarcodeValue.set(undefined)
  }

  private showScanFeedback(barcodeValue: string) {
    this.recentlyScannedBarcodeValue.set(barcodeValue)
    this.scanAnnouncement.set(`Barcode ${barcodeValue} added`)
  }

  private registerBarcodeValue(barcodeValue: string, onRegistered?: () => void) {
    const productId = this.productId()
    if (productId) {
      this.productBarcodeService.attach(productId, barcodeValue, {onSuccess: () => onRegistered?.()})
      return
    }
    if (!this.stagedBarcodeValues().includes(barcodeValue)) {
      this.stagedBarcodeValues.set([...this.stagedBarcodeValues(), barcodeValue])
    }
    onRegistered?.()
  }

  removeRow(row: BarcodeRow) {
    if (row.productBarcodeId) {
      this.productBarcodeService.expire(row.productBarcodeId)
      return
    }
    this.stagedBarcodeValues.set(this.stagedBarcodeValues().filter(barcodeValue => barcodeValue !== row.barcodeValue))
  }
}
