import {Pipe, PipeTransform} from '@angular/core'
import {TaxCategory} from '../../api/platform-level/tax-type/tax-category.enum'
import {OrgTaxTypeAddFormDefinition} from '../../components/organization-level/core/org-tax-type/org-tax-type-add-form/org-tax-type-add-form.definition'

@Pipe({
  name: 'needsTaxCategoryChoice', standalone: true
})
export class NeedsTaxCategoryChoicePipe implements PipeTransform {
  transform(supportedTaxCategories: TaxCategory[]): boolean {
    return OrgTaxTypeAddFormDefinition.needsTaxCategoryChoice(supportedTaxCategories)
  }
}
