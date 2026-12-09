import {Component, computed, inject, input, OnInit} from '@angular/core'
import {FormsModule, ReactiveFormsModule} from '@angular/forms'
import {ButtonDirective} from 'primeng/button'
import {Chip} from 'primeng/chip'
import {Checkbox} from 'primeng/checkbox'
import {InputGroup} from 'primeng/inputgroup'
import {InputGroupAddon} from 'primeng/inputgroupaddon'
import {InputText} from 'primeng/inputtext'
import {Select} from 'primeng/select'
import {ProductDetail} from '../../../../../api/cross-tier/retail/product/product-detail.model'
import {ProductCategoryService} from '../../../../../api/organization-level/retail/product-category/product-category.service'
import {ProductGroupService} from '../../../../../api/organization-level/retail/product-group/product-group.service'
import {ProductStatus} from '../../../../../api/cross-tier/retail/product/product-status.enum'
import {TagService} from '../../../../../api/organization-level/core/tag/tag.service'
import {SchemaLevel} from '../../../../../api/platform-level/table-registry/schema-level.enum'
import {EnumToDropdownPipe} from '../../../../../utils/pipes/enum-to-dropdown.pipe'
import {FormFieldLayout} from '../../../../reusable/form-field/form-field-layout'
import {FormFieldComponent} from '../../../../reusable/form-field/form-field.component'
import {BarcodeScanDirective} from '../../../../reusable/barcode-scan/barcode-scan.directive'
import {BarcodeScanIndicatorComponent} from '../../../../reusable/barcode-scan/barcode-scan-indicator.component'
import {ProductFilterService} from '../product-filter.service'
import {Module} from '../../../../../api/platform-level/organization/module.enum'
import {ModuleService} from '../../../../../utils/access/module.service'

@Component({
  selector: 'esr-product-filter',
  templateUrl: './product-filter.component.html',
  imports: [
    InputGroup,
    InputGroupAddon,
    FormFieldComponent,
    FormsModule,
    InputText,
    ReactiveFormsModule,
    Select,
    EnumToDropdownPipe,
    Checkbox,
    ButtonDirective,
    Chip,
    BarcodeScanDirective,
    BarcodeScanIndicatorComponent
  ]
})
export class ProductFilterComponent<PRODUCT extends ProductDetail> implements OnInit {
  private readonly productCategoryService = inject(ProductCategoryService)
  private readonly productGroupService = inject(ProductGroupService)
  private readonly tagService = inject(TagService)
  readonly productFilterService: ProductFilterService<PRODUCT> = inject(ProductFilterService<PRODUCT>)
  private readonly moduleService = inject(ModuleService)
  protected readonly barcodeScanningGranted = computed(() => this.moduleService.has(Module.BARCODE_SCANNING))

  readonly schemaLevel = input.required<SchemaLevel>()

  readonly FormFieldDirection = FormFieldLayout
  readonly ProductStatus = ProductStatus
  readonly SchemaLevel = SchemaLevel

  readonly productCategories = this.productCategoryService.selectAll
  readonly productTags = this.tagService.productTags

  readonly barcodeValues = this.productFilterService.barcodeValues

  readonly referenceNumberPlaceholder = computed(() =>
    this.productFilterService.requireClientSideFilter() ? 'Contains ...' : 'Starts with...'
  )

  ngOnInit() {
    this.tagService.fetch()
    this.productCategoryService.fetch()
    this.productGroupService.fetch()
  }
}
