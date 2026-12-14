import {NgTemplateOutlet} from '@angular/common'
import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  effect,
  inject,
  input,
  OnInit,
  output,
  TemplateRef,
  untracked,
  viewChild
} from '@angular/core'
import {EntityId} from '@ngrx/signals/entities'
import {InputGroup} from 'primeng/inputgroup'
import {InputGroupAddon} from 'primeng/inputgroupaddon'
import {Select} from 'primeng/select'
import {Skeleton} from 'primeng/skeleton'
import {AppendTo} from 'primeng/types/shared'
import {ProductSearchParameters} from '../../../../api/cross-tier/retail/product/product-search-parameters.model'
import {UnitConversionGraphService} from '../../../../api/organization-level/retail/unit-conversion/unit-conversion-graph.service'
import {PaginatedBaseService} from '../../../../api/util/paginated-api/paginated-base.service'
import {ProductLabelPipe} from '../../../../utils/pipes/product-label.pipe'
import {toSelectItems} from '../../../../utils/types/select-item.type'
import {BarcodeScanDirective} from '../../../reusable/barcode-scan/barcode-scan.directive'
import {BarcodeScanIndicatorComponent} from '../../../reusable/barcode-scan/barcode-scan-indicator.component'
import {FormFieldLayout} from '../../../reusable/form-field/form-field-layout'
import {FormFieldComponent} from '../../../reusable/form-field/form-field.component'
import {HasFilteredDataComponent} from '../../../reusable/has-filtered-data.component'
import {LocationProductLookupKind, LocationProductLookupKinds} from './location-product-lookup-kinds'
import {ProductLookupFilterService} from './product-lookup-filter.service'
import {Module} from '../../../../api/platform-level/organization/module.enum'
import {ModuleService} from '../../../../utils/access/module.service'

@Component({
  selector: 'esr-location-product-lookup',
  templateUrl: 'location-product-lookup.component.html',
  imports: [
    FormFieldComponent,
    Select,
    Skeleton,
    InputGroup,
    InputGroupAddon,
    NgTemplateOutlet,
    BarcodeScanDirective,
    BarcodeScanIndicatorComponent
  ]
})
export class LocationProductLookupComponent<KIND extends LocationProductLookupKind>
  extends HasFilteredDataComponent implements OnInit {

  readonly kind = input.required<KIND>()
  readonly layout = input(FormFieldLayout.HORIZONTAL)
  readonly selectedProductIds = input<string[]>([])
  readonly appendTo = input<AppendTo>()
  readonly productSelected = output<LocationProductLookupKinds[KIND]>()
  readonly supportsBarcodeScanning = input(false, {transform: booleanAttribute})
  readonly pauseScans = input(false)

  readonly barcodeScanned = output<string>()
  readonly productOptionTemplate = contentChild<TemplateRef<unknown>>('productOption')
  private readonly productSelect = viewChild.required(Select)

  readonly contentClass = computed(() => this.layout() === FormFieldLayout.COMPACT ? 'w-full' : 'col-5')

  private readonly productQuickSearchService =
    inject<PaginatedBaseService<LocationProductLookupKinds[KIND], ProductSearchParameters>>(PaginatedBaseService)

  private readonly unitConversionGraphService = inject(UnitConversionGraphService)

  private readonly moduleService = inject(ModuleService)
  protected readonly barcodeScanningGranted = computed(() => this.moduleService.has(Module.BARCODE_SCANNING))

  private readonly productFilterService =
    inject<ProductLookupFilterService<LocationProductLookupKinds[KIND]>>(ProductLookupFilterService)
  protected override readonly applyFilters$ = this.productFilterService.applyFilters$

  private readonly searchValueFormControl = this.productFilterService.filterForm.get('searchText')

  readonly listenForScans = computed(() => !this.pauseScans())

  pushToSearch(searchText: string) {
    this.searchValueFormControl?.setValue(searchText)
  }

  private readonly loadedProducts = computed(() =>
    this.productFilterService.filteredProducts().filter(product => !product.placeholder)
  )

  readonly productsMap = computed(() => {
    const map = new Map<EntityId, LocationProductLookupKinds[KIND]>()
    this.productFilterService.filteredProducts().forEach(product => map.set(product.id, product))
    return map
  })

  readonly productOptions = computed(() =>
    toSelectItems(this.loadedProducts(), {
      itemValueBy: this.extractValueFromProduct,
      itemLabelBy: this.extractLabelFromProduct
    })
  )

  readonly dependenciesLoading = computed(() =>
    this.productQuickSearchService.selectLoading() || this.unitConversionGraphService.isLoading()
  )

  private readonly pushSelectedProductsToDeferred = effect(() => {
    const selectedProducts = this.selectedProductIds()
    untracked(() => {
      if (selectedProducts.length) {
        this.productFilterService.resetExternalParameters({excludeIds: selectedProducts})
      }
    })
  })

  override ngOnInit() {
    if (this.selectedProductIds().length) {
      this.productFilterService.resetExternalParameters({excludeIds: this.selectedProductIds()})
    }
    super.ngOnInit()
  }

  private readonly extractLabelFromProduct = (product: LocationProductLookupKinds[KIND]): string => {
    return ProductLabelPipe.prototype.transform(product)
  }

  private readonly extractValueFromProduct = (product: LocationProductLookupKinds[KIND]): EntityId => {
    return product.id as EntityId
  }

  emitSelectedProduct(locationProductId: EntityId) {
    const selectedProduct = this.productsMap().get(locationProductId)
    if (selectedProduct && !selectedProduct.placeholder) {
      this.productSelected.emit(selectedProduct)
    }
  }

  emitPickedProduct(locationProductId: EntityId) {
    if (locationProductId) {
      this.emitSelectedProduct(locationProductId)
      this.productSelect().clear()
    }
  }
}
