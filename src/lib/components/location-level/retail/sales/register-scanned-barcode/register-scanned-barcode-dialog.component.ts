import {HttpErrorResponse} from '@angular/common/http'
import {Component, computed, inject} from '@angular/core'
import {MessageService} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {Dialog} from 'primeng/dialog'
import {ProductForSale} from '../../../../../api/location-level/retail/product-lookup/product-for-sale.model'
import {ProductBarcodeService} from '../../../../../api/organization-level/retail/product-barcode/product-barcode.service'
import {parseError} from '../../../../../utils/errors'
import {FormFieldLayout} from '../../../../reusable/form-field/form-field-layout'
import {
  SaleProductLookupComponent
} from '../../location-product-lookup/sale-product-lookup/sale-product-lookup.component'
import {SaleFormContext} from '../form-utils/sale-form-context'

@Component({
  selector: 'esr-register-scanned-barcode-dialog',
  templateUrl: 'register-scanned-barcode-dialog.component.html',
  imports: [
    Dialog,
    ButtonDirective,
    SaleProductLookupComponent
  ]
})
export class RegisterScannedBarcodeDialogComponent {
  protected readonly context = inject(SaleFormContext)
  private readonly productBarcodeService = inject(ProductBarcodeService)
  private readonly messageService = inject(MessageService)

  readonly unregisteredBarcodeValue = this.context.unregisteredBarcodeValue
  readonly dialogVisible = computed(() => this.unregisteredBarcodeValue() !== null)
  readonly compactLayout = FormFieldLayout.COMPACT

  registerBarcode(productForSale: ProductForSale) {
    const barcodeValue = this.unregisteredBarcodeValue()
    if (!barcodeValue) {
      return
    }
    this.productBarcodeService.attach(productForSale.orgProductId, barcodeValue, {
      onFail: httpErrorResponse => this.reportAttachFailure(barcodeValue, httpErrorResponse)
    })
    this.context.addProductOrIncrementLine(productForSale)
    this.context.dismissBarcodeRegistration()
  }

  private reportAttachFailure(barcodeValue: string, httpErrorResponse: HttpErrorResponse) {
    this.messageService.add({
      severity: 'error',
      summary: `Barcode ${barcodeValue} was not registered`,
      detail: parseError(httpErrorResponse).join(' ')
    })
  }

  onVisibleChange(visible: boolean) {
    if (!visible) {
      this.context.dismissBarcodeRegistration()
    }
  }
}
