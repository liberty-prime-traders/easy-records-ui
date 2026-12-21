import {Pipe, PipeTransform} from '@angular/core'
import {OrgTaxTypeDefaultCategory} from '../../../../../api/organization-level/core/org-tax-type-default-category/org-tax-type-default-category.model'
import {addDays} from '../../../../../utils/dates'

@Pipe({name: 'precedingDefault', standalone: true})
export class PrecedingDefaultPipe implements PipeTransform {

  transform(defaultCategory: OrgTaxTypeDefaultCategory, history: OrgTaxTypeDefaultCategory[]): OrgTaxTypeDefaultCategory | undefined {
    const dayBeforeStart = addDays(defaultCategory.startDate, -1)
    return history.find(candidate => candidate.endDate === dayBeforeStart)
  }
}
