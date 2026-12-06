import {NgClass, NgTemplateOutlet} from '@angular/common'
import {Component, computed, inject, input, signal} from '@angular/core'
import {toSignal} from '@angular/core/rxjs-interop'
import {FormControl, FormsModule} from '@angular/forms'
import {EntityId} from '@ngrx/signals/entities'
import {BlockUIModule} from 'primeng/blockui'
import {ButtonDirective} from 'primeng/button'
import {Divider} from 'primeng/divider'
import {Message} from 'primeng/message'
import {TableModule} from 'primeng/table'
import {ProductDetail} from '../../../../../api/cross-tier/retail/product/product-detail.model'
import {SchemaLevel} from '../../../../../api/platform-level/table-registry/schema-level.enum'
import {UserContextService} from '../../../../../utils/services/auth/user-context.service'
import {SessionContextService} from '../../../../../utils/services/session-context.service'
import {
  OpeningStockGridComponent
} from '../../../../location-level/retail/opening-stock/opening-stock-grid.component'
import {
  OpeningStockBulkUploadComponent
} from '../../../../location-level/retail/opening-stock/opening-stock-bulk-upload.component'
import {BulkProductImportComponent} from '../../../../organization-level/retail/products/bulk-product-import/bulk-product-import.component'
import {
  OrganizationProductDetailComponent
} from '../../../../organization-level/retail/products/product-detail/organization-product-detail.component'
import {OrganizationProductFormComponent} from '../../../../organization-level/retail/products/product-form/organization-product-form.component'
import {AutoStretchDirective} from '../../../../reusable/auto-stretch.directive'
import {HasFilteredDataComponent} from '../../../../reusable/has-filtered-data.component'
import {SearchComponent} from '../../../../reusable/search.component'
import {ProductFilterComponent} from '../filter-screen/product-filter.component'
import {ProductFilterService} from '../product-filter.service'
import {ProductGridComponent} from '../product-grid/product-grid.component'

@Component({
  selector: 'esr-product',
  templateUrl: 'product-general.component.html',
  imports: [
    TableModule,
    Divider,
    BlockUIModule,
    FormsModule,
    ButtonDirective,
    BulkProductImportComponent,
    OrganizationProductFormComponent,
    OrganizationProductDetailComponent,
    ProductFilterComponent,
    SearchComponent,
    Message,
    NgClass,
    NgTemplateOutlet,
    ProductFilterComponent,
    ProductGridComponent,
    OpeningStockGridComponent,
    OpeningStockBulkUploadComponent,
    AutoStretchDirective
  ]
})
export class ProductGeneralComponent<PRODUCT extends ProductDetail> extends HasFilteredDataComponent {

  private readonly productFilterService = inject(ProductFilterService<PRODUCT>)
  readonly sessionContextService = inject(SessionContextService)
  private readonly userContextService = inject(UserContextService)

  protected override readonly applyFilters$ = this.productFilterService.applyFilters$
  readonly searchValueFormControl = this.productFilterService.filterForm.get('searchText')! as FormControl<string>
  private readonly advancedFilterApplied$ = this.productFilterService.advancedFilterInUse$
  readonly advancedFilterApplied = toSignal(this.advancedFilterApplied$, {initialValue: false})
  readonly showBulkImport = this.userContextService.isLibertyAdmin

  readonly SchemaLevel = SchemaLevel
  readonly schemaLevel = input.required<SchemaLevel>()

  readonly selectedProductId = signal<EntityId | undefined>(undefined)
  readonly addingNewProductIsActive = signal(false)
  readonly rowIsExpanded = signal<boolean>(false)
  readonly showBulkImportScreen = signal(false)
  readonly openingStockEditMode = signal(false)

  readonly locationName = computed(() =>
    this.sessionContextService.selectedLocation()?.name ?? ''
  )

  readonly organizationName = computed(() =>
    this.sessionContextService.selectedOrganization()?.name ?? ''
  )

  showScreenThatAddsNewProduct() {
    this.addingNewProductIsActive.set(true)
  }

  hideScreenThatAddsNewProduct() {
    this.addingNewProductIsActive.set(false)
  }

  openCreatedProduct(createdProductId: EntityId) {
    this.hideScreenThatAddsNewProduct()
    this.selectedProductId.set(createdProductId)
  }

  toggleBulkImport() {
    this.showBulkImportScreen.set(!this.showBulkImportScreen())
  }

  toggleOpeningStockEditMode() {
    this.openingStockEditMode.set(!this.openingStockEditMode())
  }

  finishBulkImport() {
    this.showBulkImportScreen.set(false)
  }
}
