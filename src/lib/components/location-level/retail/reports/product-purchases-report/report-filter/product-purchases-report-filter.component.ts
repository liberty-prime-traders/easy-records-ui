import {Component, inject} from '@angular/core'
import {FormField} from '@angular/forms/signals'
import {ButtonDirective} from 'primeng/button'
import {Chip} from 'primeng/chip'
import {DatePicker} from 'primeng/datepicker'
import {Fieldset} from 'primeng/fieldset'
import {Select} from 'primeng/select'
import {LOCATION_PRODUCT_LOOKUP} from '../../../location-product-lookup/location-product-lookup-providers.directive'
import {FormFieldLayout} from '../../../../../reusable/form-field/form-field-layout'
import {ProductPurchasesReportFilterState} from './product-purchases-report-filter.state'

@Component({
  selector: 'esr-product-purchases-report-filter',
  templateUrl: 'product-purchases-report-filter.component.html',
  imports: [
    FormField,
    ButtonDirective,
    Chip,
    DatePicker,
    Fieldset,
    Select,
    ...LOCATION_PRODUCT_LOOKUP
  ]
})
export class ProductPurchasesReportFilterComponent {
  readonly filterState = inject(ProductPurchasesReportFilterState)
  readonly FormFieldLayout = FormFieldLayout
}
