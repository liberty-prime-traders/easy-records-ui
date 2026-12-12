import {Pipe, PipeTransform} from '@angular/core'
import {
  TaxCategory,
  TaxCategoryOption,
  taxCategoryOptionsFor
} from '../../api/platform-level/tax-type/tax-category.enum'

@Pipe({
  name: 'taxCategoryOptions', standalone: true
})
export class TaxCategoryOptionsPipe implements PipeTransform {
  transform(supportedTaxCategories: TaxCategory[]): TaxCategoryOption[] {
    return taxCategoryOptionsFor(supportedTaxCategories)
  }
}
