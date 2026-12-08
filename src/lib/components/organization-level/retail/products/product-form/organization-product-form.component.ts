import {
  Component,
  computed,
  effect,
  inject,
  Input,
  model,
  OnInit,
  output,
  Signal,
  signal,
  untracked
} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {EntityId} from '@ngrx/signals/entities'
import {form, FormField} from '@angular/forms/signals'
import {ButtonDirective} from 'primeng/button'
import {InputText} from 'primeng/inputtext'
import {Panel} from 'primeng/panel'
import {PickList} from 'primeng/picklist'
import {Select} from 'primeng/select'
import {ProductStatus} from '../../../../../api/cross-tier/retail/product/product-status.enum'
import {Tag} from '../../../../../api/organization-level/core/tag/tag.model'
import {TagService} from '../../../../../api/organization-level/core/tag/tag.service'
import {ProductCategory} from '../../../../../api/organization-level/retail/product-category/product-category.model'
import {
  ProductCategoryService
} from '../../../../../api/organization-level/retail/product-category/product-category.service'
import {ProductGroup} from '../../../../../api/organization-level/retail/product-group/product-group.model'
import {ProductGroupService} from '../../../../../api/organization-level/retail/product-group/product-group.service'
import {OrganizationProduct} from '../../../../../api/organization-level/retail/product/organization-product.model'
import {
  OrganizationProductService
} from '../../../../../api/organization-level/retail/product/organization-product.service'
import {UnitGroupService} from '../../../../../api/organization-level/retail/unit-group/unitgroup.service'
import {UnitValue} from '../../../../../api/organization-level/retail/unit-value/unitvalue.model'
import {UnitValueService} from '../../../../../api/organization-level/retail/unit-value/unitvalue.service'
import {ToSelectItemOptions, toSelectItems} from '../../../../../utils/types/select-item.type'
import {BaseFormComponent} from '../../../../reusable/base-form.component'
import {DeleteActionComponent} from '../../../../reusable/form-actions/delete-action.component'
import {FormActionsDirective} from '../../../../reusable/form-actions/form-actions.directive'
import {FormFeedbackComponent} from '../../../../reusable/form-actions/form-feedback.component'
import {ResetActionDirective} from '../../../../reusable/form-actions/reset-action.directive'
import {SaveActionDirective} from '../../../../reusable/form-actions/save-action.directive'
import {FormFieldComponent} from '../../../../reusable/form-field/form-field.component'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'
import {OrganizationProductFormDefinition} from './organization-product-form.definition'
import {ProductBarcodePanelComponent} from './product-barcode-panel.component'
import {ProductFormTagDisplayComponent} from './tag-display.component'
import {Module} from '../../../../../api/platform-level/organization/module.enum'
import {ModuleService} from '../../../../../utils/access/module.service'

@Component({
  selector: 'esr-organization-product-form',
  templateUrl: 'organization-product-form.component.html',
  imports: [
    InputText,
    FormActionsDirective,
    SaveActionDirective,
    ResetActionDirective,
    DeleteActionComponent,
    FormFeedbackComponent,
    FormFieldComponent,
    Select,
    FormField,
    Panel,
    ProductFormTagDisplayComponent,
    ProductBarcodePanelComponent,
    FormsModule,
    PickList,
    ButtonDirective,
    LoadingContainerComponent
  ]
})
export class OrganizationProductFormComponent extends BaseFormComponent<OrganizationProductService> implements OnInit {

  private readonly productService = inject(OrganizationProductService)
  private readonly productGroupService = inject(ProductGroupService)
  private readonly productCategoryService = inject(ProductCategoryService)
  private readonly unitValueService = inject(UnitValueService)
  private readonly unitGroupService = inject(UnitGroupService)
  private readonly tagService = inject(TagService)
  private readonly moduleService = inject(ModuleService)
  protected readonly barcodeScanningGranted = computed(() => this.moduleService.has(Module.BARCODE_SCANNING))
  protected override apiService: OrganizationProductService =  this.productService

  readonly productCreated = output<EntityId>()
  readonly productUpdated = output<void>()

  @Input()
  set product(product: OrganizationProduct|null) {
    if (product) {
      this.originalProduct.set(product)
      this.productFormValue.set(OrganizationProductFormDefinition.convertToFormModel(product))
      this.selectedTags.set(Array.from(product.activeTags ?? []))
    }
  }

  readonly originalProduct = signal<OrganizationProduct|undefined>(undefined)
  readonly stagedBarcodeValues = signal<string[]>([])
  private readonly selectedBaseUnitGroupId = computed(() => this.productFormValue().baseUnitGroupId)
  private readonly productTags = this.tagService.productTags
  readonly unitGroups = this.unitGroupService.selectAll
  readonly selectedTags = model<Partial<Tag>[]>([])
  readonly unitValues: Signal<Array<UnitValue>> = this.unitValueService.selectForGroup(this.selectedBaseUnitGroupId)

  readonly originalTagIds = computed(() =>
    new Set(this.originalProduct()?.activeTags?.map(tag => String(tag.id)) ?? [])
  )

  readonly productIsInactive = computed(() =>
    this.originalProduct() && this.originalProduct()?.status !== ProductStatus.ACTIVE
  )

  readonly availableTags = computed(() =>
    this.productTags().filter(tag => !this.originalTagIds().has(String(tag.id)))
  )

  readonly productFormValue = signal<OrganizationProductFormDefinition.ProductFormModel>(
    OrganizationProductFormDefinition.defaultProductFormModel
  )

  readonly dependenciesLoading = computed(() =>
    this.productGroupService.selectLoading()
    || this.unitValueService.selectLoading()
    || this.unitGroupService.selectLoading()
    || this.productCategoryService.selectLoading()
    || this.tagService.selectLoading()
  )

  private readonly productGroupDropdownConfig: ToSelectItemOptions<ProductCategory, ProductGroup> = {
    itemValueBy: (productGroup: ProductGroup) => productGroup.id,
    itemLabelBy: (productGroup: ProductGroup) => productGroup.groupName ?? '',
    groupBy: (productGroup: ProductGroup) => productGroup.categoryId ?? '',
    groupLabelBy: (productCategory: ProductCategory) => productCategory.categoryName ?? '',
    groupValueBy: (productCategory: ProductCategory) => productCategory.id
  }

  readonly productGroups = computed(() => {
    const productGroups = this.productGroupService.selectAll()
    const productCategories = this.productCategoryService.selectAll()
    return toSelectItems<ProductCategory, ProductGroup>(productGroups, this.productGroupDropdownConfig, productCategories)
  })

  private refetchUnitsForGroup = effect(() => {
    const unitGroupId = this.productFormValue().baseUnitGroupId
    untracked(() => this.unitValueService.refetch(unitGroupId))
  })

  readonly productForm = form(this.productFormValue, OrganizationProductFormDefinition.productFormSchema)
  readonly productFormFields = OrganizationProductFormDefinition.fieldMap

  override ngOnInit() {
    super.ngOnInit()
    this.productGroupService.fetch()
    this.unitGroupService.fetch()
    this.tagService.fetch()
    this.productCategoryService.fetch()
  }

  resetForm() {
    this.productFormValue.set(OrganizationProductFormDefinition.convertToFormModel(this.originalProduct()))
    this.selectedTags.set(Array.from(this.originalProduct()?.activeTags ?? []))
    this.stagedBarcodeValues.set([])
  }

  onTagMove() {
    this.selectedTags.set([...this.selectedTags()])
    this.updateTagsInFormModel()
  }

  upsertProduct() {
    const updatedProduct: Partial<OrganizationProduct> = OrganizationProductFormDefinition.convertToBackendModel(this.productFormValue())
    if (updatedProduct.id) {
      this.productService.put(updatedProduct, {onSuccess: () => this.productUpdated.emit()})
    } else if (this.stagedBarcodeValues().length > 0) {
      this.productService.createWithBarcodes(
        {...updatedProduct, barcodeValues: this.stagedBarcodeValues()},
        {onSuccess: createdProduct => this.productCreated.emit(createdProduct.id)}
      )
    } else {
      this.productService.post(
        updatedProduct,
        {onSuccess: createdProduct => this.productCreated.emit(createdProduct.id)}
      )
    }
  }

  deactivateProduct() {
    if (this.productFormValue()?.id) {
      this.productService.deactivateProduct(
        this.productFormValue()?.id,
        {onSuccess: () => this.productUpdated.emit()}
      )
    }
  }

  reactivateProduct() {
    if (this.productFormValue()?.id) {
      this.productService.reactivateProduct(
        this.productFormValue()?.id,
        {onSuccess: () => this.productUpdated.emit()}
      )
    }
  }

  updateTagsInFormModel() {
    const formValue = this.productFormValue()
    const selectedTagIds = new Set(this.selectedTags().map(tag => String(tag.id)))
    formValue.tagsToAdd = new Set(
      Array.from(selectedTagIds).filter(tagId => !this.originalTagIds().has(tagId))
    )
    formValue.tagsToRemove = new Set(
      Array.from(this.originalTagIds()).filter(tagId => !selectedTagIds.has(tagId))
    )
    this.productFormValue.set(formValue)
  }
}
