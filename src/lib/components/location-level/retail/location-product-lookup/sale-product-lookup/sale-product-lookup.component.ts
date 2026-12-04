import {CurrencyPipe} from '@angular/common'
import {Component} from '@angular/core'
import {Divider} from 'primeng/divider'
import {Select} from 'primeng/select'
import {Skeleton} from 'primeng/skeleton'
import {ProductForSale} from '../../../../../api/location-level/retail/product-lookup/product-for-sale.model'
import {
  SaleProductLookupQuickSearchService
} from '../../../../../api/location-level/retail/product-lookup/sale-product-lookup-quick-search.service'
import {SaleProductLookupStore} from '../../../../../api/location-level/retail/product-lookup/sale-product-lookup.store'
import {PaginatedBaseService} from '../../../../../api/util/paginated-api/paginated-base.service'
import {ProductLabelPipe} from '../../../../../utils/pipes/product-label.pipe'
import {FormFieldComponent} from '../../../../reusable/form-field/form-field.component'
import {LocationProductLookupComponent} from '../location-product-lookup.component'
import {ProductLookupFilterService} from '../product-lookup-filter.service'
import {SaleProductLookupFilterService} from './sale-product-lookup-filter.service'

@Component({
  selector: 'esr-sale-product-lookup',
  templateUrl: 'sale-product-lookup.component.html',
  providers: [
    SaleProductLookupQuickSearchService,
    SaleProductLookupStore,
    SaleProductLookupFilterService,
    {provide: PaginatedBaseService, useExisting: SaleProductLookupQuickSearchService},
    {provide: ProductLookupFilterService, useExisting: SaleProductLookupFilterService}
  ],
  imports: [
    FormFieldComponent,
    Select,
    Skeleton,
    ProductLabelPipe,
    Divider,
    CurrencyPipe
  ]
})
export class SaleProductLookupComponent extends LocationProductLookupComponent<ProductForSale> {
}
