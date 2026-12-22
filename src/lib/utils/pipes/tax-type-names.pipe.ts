import {Pipe, PipeTransform} from '@angular/core'
import {TaxType} from '../../api/platform-level/tax-type/tax-type.model'

@Pipe({
  name: 'taxTypeNames',
  standalone: true
})
export class TaxTypeNamesPipe implements PipeTransform {

  transform(taxTypeIds: string[] | null | undefined, taxTypesById: Map<string, TaxType>): string {
    return (taxTypeIds ?? [])
      .map(taxTypeId => taxTypesById.get(taxTypeId)?.name)
      .filter(taxTypeName => !!taxTypeName)
      .join(', ')
  }
}
