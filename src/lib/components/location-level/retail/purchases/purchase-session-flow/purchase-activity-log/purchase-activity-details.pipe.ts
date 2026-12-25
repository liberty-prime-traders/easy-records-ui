import {Pipe, PipeTransform} from '@angular/core'
import {PurchaseActivityAction} from '../../../../../../api/location-level/retail/purchase_activity/purchase-activity.model'
import {PrettifyEnumPipe} from '../../../../../../utils/pipes/prettify-enum.pipe'

export interface PurchaseActivityDetailText {
  label: string
  value: string
}

@Pipe({name: 'purchaseActivityDetails'})
export class PurchaseActivityDetailsPipe implements PipeTransform {
  private readonly prettifyEnumPipe = new PrettifyEnumPipe()

  transform(
    details: Record<string, unknown> | null | undefined,
    action?: PurchaseActivityAction | null
  ): PurchaseActivityDetailText[] {
    if (!details) return []
    return Object.entries(details)
      .filter(([key]) => !this.isInternalKey(key))
      .map(([key, value]) => ({
        label: this.labelFor(key, action),
        value: this.formatValue(value)
      }))
      .filter(detail => detail.value.length > 0)
  }

  private labelFor(key: string, action?: PurchaseActivityAction | null): string {
    if (key === 'count') {
      if (action === PurchaseActivityAction.LINE_ADDED) return 'Products Added'
      if (action === PurchaseActivityAction.LINE_UPDATED) return 'Products Updated'
      if (action === PurchaseActivityAction.LINE_REMOVED) return 'Products Removed'
      return 'Products'
    }
    return this.prettifyEnumPipe.transform(key)
  }

  private formatValue(detailValue: unknown): string {
    if (detailValue === null || detailValue === undefined) return ''
    if (typeof detailValue === 'boolean') return detailValue ? 'Yes' : 'No'
    if (Array.isArray(detailValue)) {
      return detailValue.map(item => this.formatValue(item)).filter(value => value.length > 0).join(', ')
    }
    if (typeof detailValue === 'object') {
      return Object.entries(detailValue)
        .filter(([key, nestedValue]) =>
          !this.isInternalKey(key) && nestedValue !== null && nestedValue !== undefined)
        .map(([key, nestedValue]) => {
          const nestedText = this.formatValue(nestedValue)
          return nestedText.length > 0 ? `${this.prettifyEnumPipe.transform(key)}: ${nestedText}` : ''
        })
        .filter(text => text.length > 0)
        .join('; ')
    }
    if (typeof detailValue === 'string' && /^[A-Z][A-Z_]+$/.test(detailValue)) {
      return this.prettifyEnumPipe.transform(detailValue)
    }
    return String(detailValue)
  }

  private isInternalKey(key: string): boolean {
    return key === 'id' || key.endsWith('Id')
  }
}
