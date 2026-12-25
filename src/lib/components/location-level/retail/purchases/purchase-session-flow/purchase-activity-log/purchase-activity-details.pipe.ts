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
      value: this.formatValue(value)
    }))
  }

  private formatValue(detailValue: unknown): string {
    if (detailValue === null || detailValue === undefined) return '--'
    if (typeof detailValue === 'boolean') return detailValue ? 'Yes' : 'No'
    if (Array.isArray(detailValue)) return detailValue.map(item => this.formatValue(item)).join(', ')
    if (typeof detailValue === 'object') {
      return Object.entries(detailValue)
        .filter(([, nestedValue]) => nestedValue !== null && nestedValue !== undefined)
        .map(([key, nestedValue]) =>
          `${this.prettifyEnumPipe.transform(key)}: ${this.formatValue(nestedValue)}`)
        .join('; ')
    }
    return String(detailValue)
  }
}
