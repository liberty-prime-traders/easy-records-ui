import {Pipe, PipeTransform} from '@angular/core'
import {TaxCategoryUsage} from '../../../../../api/organization-level/core/org-tax-type-category/org-tax-type-category.model'

interface TaxCategoryUse {
  currentDefault: boolean
  usedBy: TaxCategoryUsage[]
}

@Pipe({
  name: 'taxCategoryUsedByLabel', standalone: true
})
export class TaxCategoryUsedByLabelPipe implements PipeTransform {
  transform(taxCategoryUse: TaxCategoryUse): string {
    const usages = taxCategoryUse.usedBy.map(usage => `${usage.count} ${usage.noun}`)
    const parts = taxCategoryUse.currentDefault ? ['Default', ...usages] : usages
    return parts.length > 0 ? parts.join(', ') : 'Not used'
  }
}
