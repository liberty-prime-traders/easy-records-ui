import {Pipe, PipeTransform} from '@angular/core'
import {
  SaleActivityDetailEntry,
  SaleActivityDetailLayout
} from '../../../../../api/location-level/retail/sale_activity/sale-activity.model'
import {PrettifyEnumPipe} from '../../../../../utils/pipes/prettify-enum.pipe'

export interface SaleActivityDetailText {
  label: string
  value: string
}

export interface SaleActivityDetailLines {
  inline: SaleActivityDetailText[]
  blocks: SaleActivityDetailText[]
}

@Pipe({name: 'saleActivityDetails'})
export class SaleActivityDetailsPipe implements PipeTransform {
  private readonly prettifyEnumPipe = new PrettifyEnumPipe()

  transform(detailEntries: SaleActivityDetailEntry[]): SaleActivityDetailLines {
    const describe = (detailEntry: SaleActivityDetailEntry): SaleActivityDetailText => ({
      label: this.prettifyEnumPipe.transform(detailEntry.key),
      value: formatValue(detailEntry.value),
    })
    return {
      inline: detailEntries.filter(isInline).map(describe),
      blocks: detailEntries.filter(detailEntry => !isInline(detailEntry)).map(describe),
    }
  }
}

const isInline = (detailEntry: SaleActivityDetailEntry): boolean =>
  detailEntry.layout === SaleActivityDetailLayout.INLINE

const formatValue = (detailValue: unknown): string =>
  detailValue === null || detailValue === undefined ? '—' : String(detailValue)
