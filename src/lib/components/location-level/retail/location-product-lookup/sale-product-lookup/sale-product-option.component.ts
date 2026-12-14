import {CurrencyPipe} from '@angular/common'
import {Component, input} from '@angular/core'
import {Divider} from 'primeng/divider'
import {ProductForSale} from '../../../../../api/location-level/retail/product-lookup/product-for-sale.model'
import {ProductLabelPipe} from '../../../../../utils/pipes/product-label.pipe'

@Component({
  selector: 'esr-sale-product-option',
  template: `
    <div class="flex flex-column gap-1">
      {{ product() | productLabel }}
      <small class="block flex gap-2 info-message">
        Available: {{ product().quantityAvailableBreakdown }}

        @if (product().quantityReserved) {
          ({{ product().quantityOnHandBreakdown }} on hand, {{ product().quantityReserved }} reserved)
        }

        <p-divider layout="vertical" class="p-0 m-0 mr-1"/>

        {{ product().defaultSalePrice | currency }}
      </small>
    </div>
  `,
  imports: [
    ProductLabelPipe,
    Divider,
    CurrencyPipe
  ]
})
export class SaleProductOptionComponent {
  readonly product = input.required<ProductForSale>()
}
