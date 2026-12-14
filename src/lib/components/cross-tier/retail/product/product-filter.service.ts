import {computed, effect, inject, untracked} from '@angular/core'
import {toSignal} from '@angular/core/rxjs-interop'
import {Validators} from '@angular/forms'
import {ProductDetail} from '../../../../api/cross-tier/retail/product/product-detail.model'
import {ProductSearchParameters} from '../../../../api/cross-tier/retail/product/product-search-parameters.model'
import {ProductStatus} from '../../../../api/cross-tier/retail/product/product-status.enum'
import {ProductGroupService} from '../../../../api/organization-level/retail/product-group/product-group.service'
import {ProductBarcodeService} from '../../../../api/organization-level/retail/product-barcode/product-barcode.service'
import {PaginatedBaseService} from '../../../../api/util/paginated-api/paginated-base.service'
import {BaseFilterService} from '../../../../utils/services/base-filter.service'
import {ProductFilterHelper} from './product-filter-helper'


export abstract class ProductFilterService<PRODUCT extends ProductDetail>
  extends BaseFilterService<PRODUCT, ProductSearchParameters> {

  private readonly productGroupService = inject(ProductGroupService)
  private readonly productBarcodeService = inject(ProductBarcodeService)
  private readonly productFilterHelper = new ProductFilterHelper(this.filterForm)

  readonly filteredProducts = this.filteredEntities
  readonly maxBarcodeValues = 20

  readonly barcodeValues = toSignal(this.filterForm.controls['barcodeValues'].valueChanges, {
    initialValue: this.filterForm.controls['barcodeValues'].value as string[]
  })

  private readonly loadBarcodesForClientSideSearch = effect(() => {
    const barcodesNeeded = this.requireClientSideFilter() && this.barcodeValues().length > 0
    if (barcodesNeeded && !this.productBarcodeService.selectLoading()) {
      untracked(() => this.productBarcodeService.loadAllBarcodesOnce())
    }
  })

  private readonly orgProductIdsWithEnteredBarcodes = computed(() => {
    const enteredBarcodeValues = new Set<string>(this.barcodeValues())
    const orgProductIds = new Set<string>()
    this.productBarcodeService.selectAllAsMap().forEach((productBarcodes, orgProductId) => {
      const hasActiveEnteredBarcode = productBarcodes.some(productBarcode =>
        !productBarcode.endOn && enteredBarcodeValues.has(productBarcode.barcodeValue)
      )
      if (hasActiveEnteredBarcode) {
        orgProductIds.add(orgProductId)
      }
    })
    return orgProductIds
  })

  protected abstract orgProductIdOf(product: PRODUCT): string

  protected override detectAdvancedFiltersApplied = this.productFilterHelper.detectBasicAdvancedFiltersApplied

  protected constructor(
    protected override readonly searchService: PaginatedBaseService<PRODUCT, ProductSearchParameters>
  ) {
    super(searchService)
  }

  override getFilterForm(){
    return this.formBuilder.group({
      searchText: [''],
      referenceNumber: [''],
      categoryIds: [[]],
      tagIds: [[]],
      productGroupNames: [[]],
      barcodeValues: [[] as string[]],
      statusList: [[ProductStatus.ACTIVE], [Validators.required]]
    })
  }

  protected override convertFormValueToSearchParameters(): ProductSearchParameters {
    const formValue = this.filterForm.value
    return {
      searchText: formValue.searchText,
      referenceNumber: formValue.referenceNumber,
      categoryIds: formValue.categoryIds,
      tagIds: formValue.tagIds,
      statusList: formValue.statusList,
      barcodeValues: formValue.barcodeValues
    } as ProductSearchParameters
  }

  addBarcodeValues(rawValue: string) {
    const candidates = rawValue.split(/[\n\t,]/).map(value => value.trim()).filter(Boolean)
    if (candidates.length === 0) {
      return
    }
    const barcodeValuesControl = this.filterForm.controls['barcodeValues']
    const mergedBarcodeValues = Array.from(new Set([...barcodeValuesControl.value, ...candidates]))
    barcodeValuesControl.setValue(mergedBarcodeValues.slice(0, this.maxBarcodeValues))
  }

  removeBarcodeValue(barcodeValue: string) {
    const barcodeValuesControl = this.filterForm.controls['barcodeValues']
    barcodeValuesControl.setValue(barcodeValuesControl.value.filter((value: string) => value !== barcodeValue))
  }

  override afterExternalParametersReset(parameters: Partial<ProductSearchParameters>) {
    this.excludeIds.set(parameters.excludeIds ? new Set(parameters.excludeIds) : new Set())
  }

  protected override passesClientSideFilters(product: PRODUCT): boolean {
    if (!this.productFilterHelper.matchesSearchText(product)) return false
    if (!this.filterForm.valid) return true

    return (
      this.productFilterHelper.matchesReferenceNumber(product)
        && this.productFilterHelper.belongsToSelectedCategories(product, this.getProductGroupIdsForCategories)
        && this.productFilterHelper.hasAllSelectedTags(product)
        && this.productFilterHelper.matchesSelectedStatus(product)
        && this.matchesEnteredBarcodes(product)
    )
  }

  protected override filtersWidenBeyondLastLoad(): boolean {
    const loadedStatuses = new Set(this.searchService.lastSearchParams()?.statusList ?? [])
    const filteredStatuses: ProductStatus[] = this.filterForm.value.statusList ?? []
    return filteredStatuses.some(filteredStatus => !loadedStatuses.has(filteredStatus))
  }

  private matchesEnteredBarcodes(product: PRODUCT): boolean {
    return this.barcodeValues().length === 0
      || this.orgProductIdsWithEnteredBarcodes().has(this.orgProductIdOf(product))
  }

  private getProductGroupIdsForCategories(categoryIds: Set<string>): string[] {
    return this.productGroupService.selectAll()
      .filter(pg => pg.categoryId && categoryIds.has(pg.categoryId))
      .map(pg => String(pg.id))
  }
}
