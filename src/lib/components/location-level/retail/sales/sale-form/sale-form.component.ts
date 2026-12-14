import {Component, computed, inject, OnInit, viewChild} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {FormField} from '@angular/forms/signals'
import {MessageService} from 'primeng/api'
import {Select} from 'primeng/select'
import {ToggleButton} from 'primeng/togglebutton'
import {SaleSessionKind} from '../../../../../api/location-level/retail/sale_session/sale-session.model'
import {SaleSessionService} from '../../../../../api/location-level/retail/sale_session/sale-session.service'
import {
  UnsavedCartsSummaryService
} from '../../../../../api/location-level/retail/unsaved-carts-summary/unsaved-carts-summary.service'
import {ContactService} from '../../../../../api/organization-level/core/contact/contact.service'
import {NullSafePipe} from '../../../../../utils/pipes/null-safe.pipe'
import {AutoStretchDirective} from '../../../../reusable/auto-stretch.directive'
import {unregisteredBarcodeScansOf} from '../../../../reusable/barcode-scan/scanned-barcodes'
import {FormFieldComponent} from '../../../../reusable/form-field/form-field.component'
import {HasSubscriptionComponent} from '../../../../reusable/has-subscription.component'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'
import {FormFieldLayout} from '../../../../reusable/form-field/form-field-layout'
import {
  ScannedBarcodeRegistrationComponent
} from '../../location-product-lookup/scanned-barcode-registration/scanned-barcode-registration.component'
import {LOCATION_PRODUCT_LOOKUP} from '../../location-product-lookup/location-product-lookup-providers.directive'
import {ProductForSale} from '../../../../../api/location-level/retail/product-lookup/product-for-sale.model'
import {WALK_IN_CUSTOMER_ID} from '../walk-in-customer-id'
import {RefusedScanBatch, SaleFormContext} from '../form-utils/sale-form-context'
import {SaleFormMode} from '../form-utils/sale-form-mode.enum'
import {SaleFormNavigator} from '../form-utils/sale-form-navigator'
import {SaleFormHeaderComponent} from '../sale-form-header/sale-form-header.component'
import {SaleFormTabsComponent} from '../sale-form-tabs/sale-form-tabs.component'
import {SaleConsolidationPanelComponent} from '../sale-consolidation-panel/sale-consolidation-panel.component'
import {SaleFormSummaryComponent} from '../sale-form-summary/sale-form-summary.component'
import {UnsavedCartsComponent} from '../unsaved-carts/unsaved-carts.component'
import {Module} from '../../../../../api/platform-level/organization/module.enum'
import {ModuleService} from '../../../../../utils/access/module.service'

@Component({
  selector: 'esr-new-sale',
  templateUrl: 'sale-form.component.html',
  styleUrl: 'sale-form.component.scss',
  imports: [
    FormField,
    FormFieldComponent,
    Select,
    ToggleButton,
    SaleFormSummaryComponent,
    SaleConsolidationPanelComponent,
    SaleFormTabsComponent,
    ...LOCATION_PRODUCT_LOOKUP,
    LoadingContainerComponent,
    AutoStretchDirective,
    NullSafePipe,
    SaleFormHeaderComponent,
    UnsavedCartsComponent
  ]
})
export class SaleFormComponent extends HasSubscriptionComponent implements OnInit {

  private readonly contactService = inject(ContactService)
  private readonly context = inject(SaleFormContext)
  private readonly messageService = inject(MessageService)
  private readonly navigator = inject(SaleFormNavigator)
  private readonly saleSessionService = inject(SaleSessionService)
  private readonly saleSessionSummaryService = inject(UnsavedCartsSummaryService)
  private readonly moduleService = inject(ModuleService)
  protected readonly barcodeScanningGranted = computed(() => this.moduleService.has(Module.BARCODE_SCANNING))

  readonly compactLayout = FormFieldLayout.COMPACT
  readonly customers = this.contactService.customers
  readonly saleForm = this.context.saleForm
  readonly saleSession = this.context.saleSession
  readonly currentContactId = computed(() => this.context.currentContactId())

  readonly showUnsavedCarts = computed(() => this.navigator.mode() === SaleFormMode.PICKER)

  readonly sessionIsLoading = computed(() =>
    this.saleSessionService.selectLoading() || this.saleSessionSummaryService.selectLoading()
  )

  readonly isPendingConsolidation = computed(() => this.saleSession().kind === SaleSessionKind.PENDING_CONSOLIDATION)

  readonly canAddProducts = computed(() => this.saleSession().uiOptions.canAddLines)
  readonly selectedProductIds = computed(() => this.context.saleLines().map(saleLine => saleLine.locationProductId))
  readonly canEditCustomer = computed(() => this.saleSession().uiOptions.canChangeContact)

  private readonly scannedBarcodeRegistration = viewChild(ScannedBarcodeRegistrationComponent)
  readonly registrationIsOpen = computed(() => this.scannedBarcodeRegistration()?.isOpen() ?? false)

  private readonly listenToRefusedScanBatches = this.context.refusedScanBatches
    .pipe(takeUntilDestroyed())
    .subscribe(refusedScanBatch => this.reportRefusedScans(refusedScanBatch))

  ngOnInit() {
    this.contactService.fetch()
  }

  onCustomerChange() {
    if (!this.currentContactId()) {
      this.startNewSession();
    } else {
      this.saleSessionService.updateHeader(
        {contactId: this.saleForm.contactId().value()},
        {onSuccess: this.context.loadSession}
      )
    }
  }

  private startNewSession() {
    this.saleSessionService.startNewSession(
      {contactId: this.saleForm.contactId().value()},
      {onSuccess: this.context.loadSession}
    );
  }

  respondToWalkInCustomer(walkInCustomer: boolean) {
    const newId = walkInCustomer ? WALK_IN_CUSTOMER_ID : '';
    const wasEmpty = !this.currentContactId();
    this.saleForm.contactId().value.set(newId);
    if (walkInCustomer && wasEmpty) {
      this.startNewSession();
    } else {
      this.onCustomerChange();
    }
  }

  sendLineRequest(newProduct?: ProductForSale) {
    this.context.sendLineRequest({newProduct})
  }

  holdScan(barcodeValue: string) {
    this.context.holdScan(barcodeValue)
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

  registerScannedBarcode(productForSale: ProductForSale) {
    const scanCount = this.scannedBarcodeRegistration()?.register(productForSale.orgProductId) ?? 0
    if (scanCount > 0) {
      this.context.addProductOrIncrementLine(productForSale, scanCount)
    }
  }
}
