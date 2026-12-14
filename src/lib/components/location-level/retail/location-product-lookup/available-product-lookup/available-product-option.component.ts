import {Component, input} from '@angular/core'
import {
  ProductWithAvailability
} from '../../../../../api/location-level/retail/product-lookup/product-with-availability.model'
import {ProductLabelPipe} from '../../../../../utils/pipes/product-label.pipe'

@Component({
  selector: 'esr-available-product-option',
  template: `
    <div class="flex flex-column gap-1">
      {{ product() | productLabel }}
      <small class="block flex gap-2 info-message">
        Available: {{ product().quantityAvailableBreakdown }}

        @if (product().quantityReserved) {
          ({{ product().quantityOnHandBreakdown }} on hand, {{ product().quantityReserved }} reserved)
        }
      </small>
    </div>
  `,
  imports: [ProductLabelPipe]
})
export class AvailableProductOptionComponent {
  readonly product = input.required<ProductWithAvailability>()
}
