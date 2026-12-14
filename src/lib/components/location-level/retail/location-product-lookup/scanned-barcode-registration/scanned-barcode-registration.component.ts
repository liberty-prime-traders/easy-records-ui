import {NgTemplateOutlet} from '@angular/common'
import {HttpErrorResponse} from '@angular/common/http'
import {Component, computed, contentChild, inject, input, signal, TemplateRef} from '@angular/core'
import {MessageService} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {Dialog} from 'primeng/dialog'
import {ProductBarcodeService} from '../../../../../api/organization-level/retail/product-barcode/product-barcode.service'
import {parseError} from '../../../../../utils/errors'
import {UnregisteredBarcodeScan} from '../../../../reusable/barcode-scan/scanned-barcodes'

@Component({
  selector: 'esr-scanned-barcode-registration',
  templateUrl: 'scanned-barcode-registration.component.html',
  imports: [
    Dialog,
    ButtonDirective,
    NgTemplateOutlet
  ]
})
export class ScannedBarcodeRegistrationComponent {
  readonly documentName = input.required<string>()
  readonly productPickerTemplate = contentChild.required<TemplateRef<unknown>>('productPicker')

  private readonly productBarcodeService = inject(ProductBarcodeService)
  private readonly messageService = inject(MessageService)

  private readonly unregisteredBarcodeScans = signal<UnregisteredBarcodeScan[]>([])
  readonly unregisteredBarcodeValues = computed(() =>
    this.unregisteredBarcodeScans().map(unregisteredBarcodeScan => unregisteredBarcodeScan.barcodeValue)
  )
  private readonly chosenBarcodeValue = signal<string | null>(null)
  readonly isOpen = computed(() => this.unregisteredBarcodeValues().length > 0)
  readonly activeBarcodeValue = computed(() => {
    const chosenBarcodeValue = this.chosenBarcodeValue()
    const unregisteredBarcodeValues = this.unregisteredBarcodeValues()
    return chosenBarcodeValue && unregisteredBarcodeValues.includes(chosenBarcodeValue)
      ? chosenBarcodeValue
      : unregisteredBarcodeValues[0] ?? null
  })

  offer(unregisteredBarcodeScans: UnregisteredBarcodeScan[]) {
    this.unregisteredBarcodeScans.update(offeredBarcodeScans => {
      const scanCountsByBarcodeValue = new Map(offeredBarcodeScans.map(offeredBarcodeScan =>
        [offeredBarcodeScan.barcodeValue, offeredBarcodeScan.scanCount]
      ))
      unregisteredBarcodeScans.forEach(unregisteredBarcodeScan => scanCountsByBarcodeValue.set(
        unregisteredBarcodeScan.barcodeValue,
        (scanCountsByBarcodeValue.get(unregisteredBarcodeScan.barcodeValue) ?? 0) + unregisteredBarcodeScan.scanCount
      ))
      return [...scanCountsByBarcodeValue].map(([barcodeValue, scanCount]) => ({barcodeValue, scanCount}))
    })
  }

  choose(unregisteredBarcodeValue: string) {
    this.chosenBarcodeValue.set(unregisteredBarcodeValue)
  }

  skip(unregisteredBarcodeValue: string) {
    this.unregisteredBarcodeScans.update(offeredBarcodeScans =>
      offeredBarcodeScans.filter(offeredBarcodeScan => offeredBarcodeScan.barcodeValue !== unregisteredBarcodeValue)
    )
  }

  dismiss() {
    this.unregisteredBarcodeScans.set([])
    this.chosenBarcodeValue.set(null)
  }

  onVisibleChange(visible: boolean) {
    if (!visible) {
      this.dismiss()
    }
  }

  register(orgProductId: string): number {
    const activeBarcodeScan = this.unregisteredBarcodeScans().find(offeredBarcodeScan =>
      offeredBarcodeScan.barcodeValue === this.activeBarcodeValue()
    )
    if (!activeBarcodeScan) {
      return 0
    }
    const barcodeValue = activeBarcodeScan.barcodeValue
    this.productBarcodeService.attach(orgProductId, barcodeValue, {
      onFail: httpErrorResponse => this.reportAttachFailure(barcodeValue, httpErrorResponse)
    })
    this.skip(barcodeValue)
    return activeBarcodeScan.scanCount
  }

  private reportAttachFailure(barcodeValue: string, httpErrorResponse: HttpErrorResponse) {
    this.messageService.add({
      severity: 'error',
      summary: `Barcode ${barcodeValue} was not registered`,
      detail: parseError(httpErrorResponse).join(' ')
    })
  }
}
