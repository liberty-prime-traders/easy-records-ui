import {Pipe, PipeTransform} from '@angular/core'
import {PrettifyEnumPipe} from '../../../../../../utils/pipes/prettify-enum.pipe'

export interface PurchaseActivityDetailText {
  label: string
  value: string
}

@Pipe({name: 'purchaseActivityDetails'})
export class PurchaseActivityDetailsPipe implements PipeTransform {
  private readonly prettifyEnumPipe = new PrettifyEnumPipe()

  transform(details: Record<string, unknown> | null | undefined): PurchaseActivityDetailText[] {
    if (!details) return []
    return Object.entries(details).map(([key, value]) => ({
      label: this.prettifyEnumPipe.transform(key),
      value: formatValue(value)
    }))
  }
}

const prettifyEnumPipe = new PrettifyEnumPipe()

const formatValue = (detailValue: unknown): string => {
  if (detailValue === null || detailValue === undefined) return '—'
  if (typeof detailValue === 'object') {
    return Object.entries(detailValue as Record<string, unknown>)
      .map(([key, value]) => `${prettifyEnumPipe.transform(key)}: ${value}`)
      .join('; ')
  }
  return String(detailValue)
}
