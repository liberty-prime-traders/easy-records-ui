import {AsyncPipe} from '@angular/common'
import {Component, computed, inject, input, output, signal} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {InputNumber} from 'primeng/inputnumber'
import {Select} from 'primeng/select'
import {TableModule} from 'primeng/table'
import {LocationProduct} from '../../../../../api/location-level/retail/location-product/location-product.model'
import {StockCount, StockCountLine} from '../../../../../api/location-level/retail/stock-count/stock-count.model'
import {UnitConversionGraphService} from '../../../../../api/organization-level/retail/unit-conversion/unit-conversion-graph.service'
import {UnitDescriptionPipe} from '../../../../../api/organization-level/retail/unit-conversion/pipes/unit-description.pipe'
import {UnitPluralDerivation} from '../../../../../api/organization-level/retail/unit-conversion/unit-plural-derivation.enum'
import {UnitConversionTarget} from '../../../../../api/organization-level/retail/unit-conversion/unit-conversion-target.model'
import {ScreenSizeService} from '../../../../../utils/services/screen-size.service'
import {SelectItem, toSelectItems} from '../../../../../utils/types/select-item.type'
import {StockCountLineFilter} from '../stock-count-line-filter.enum'

@Component({
  selector: 'esr-stock-count-line-grid',
  templateUrl: 'stock-count-line-grid.component.html',
  imports: [AsyncPipe, FormsModule, InputNumber, Select, TableModule, UnitDescriptionPipe]
})
export class StockCountLineGridComponent {
  private readonly unitConversionGraphService = inject(UnitConversionGraphService)
  private readonly screenSizeService = inject(ScreenSizeService)

  readonly count = input.required<StockCount>()
  readonly productMap = input.required<Map<string, LocationProduct>>()
  readonly lineUnitChange = output<{line: StockCountLine, unitId: string}>()
  readonly lineQuantityBlur = output<StockCountLine>()
  readonly isTabletOrSmaller$ = this.screenSizeService.isTabletOrSmaller$
  readonly activeLineId = signal<string | null>(null)
  readonly lineSearch = input('')
  readonly lineFilter = input(StockCountLineFilter.ALL)
  readonly filteredLines = computed(() => {
    const term = this.lineSearch().trim().toLocaleLowerCase()
    const filter = this.lineFilter()
    return this.count().lines.filter(line => {
      const product = this.productFor(line)
      const matchesTerm = !term || [product?.productName, product?.referenceNumber, product?.productGroupName]
        .some(value => value?.toLocaleLowerCase().includes(term))
      const isCounted = line.storageCountedQuantity !== null
      return matchesTerm && (filter === StockCountLineFilter.ALL || (filter === StockCountLineFilter.COUNTED ? isCounted : !isCounted))
    })
  })

  productFor(line: StockCountLine): LocationProduct | undefined {
    return this.productMap().get(String(line.locationProductId))
  }

  unitOptions(baseUnitId: string): SelectItem<string>[] {
    const baseLabel = this.unitConversionGraphService.getUnitLabel(baseUnitId, UnitPluralDerivation.SINGULAR)
    const targets = this.unitConversionGraphService.getTargets(baseUnitId)
    const alternatives = targets
      ? toSelectItems<never, UnitConversionTarget>(Array.from(targets.values()), {
        itemLabelBy: target => this.unitConversionGraphService.getUnitLabel(target.id, UnitPluralDerivation.PLURAL),
        itemValueBy: target => target.id
      }).filter(option => option.value !== baseUnitId)
      : []
    return [
      {label: baseLabel === '_' ? 'Base unit' : baseLabel, value: baseUnitId},
      ...alternatives
    ]
  }

  canEditLine(line: StockCountLine): boolean {
    return line.unitId !== null
      && line.storageUnitsPerUserProvidedUnit !== null
      && line.storageUnitsPerUserProvidedUnit > 0
  }

  variance(line: StockCountLine): number | null {
    return line.storageCountedQuantity === null || line.expectedStorageQuantity === null
      ? null
      : line.storageCountedQuantity - line.expectedStorageQuantity
  }

  varianceInUserUnit(line: StockCountLine): number | null {
    const variance = this.variance(line)
    return variance === null || !line.storageUnitsPerUserProvidedUnit
      ? variance
      : variance / line.storageUnitsPerUserProvidedUnit
  }

  varianceLabel(line: StockCountLine): string {
    const variance = this.varianceInUserUnit(line)
    if (variance === null) return '—'
    const sign = variance > 0 ? '+' : ''
    const unitLabel = line.unitId
      ? this.unitConversionGraphService.getUnitLabel(
        line.unitId,
        Math.abs(variance) === 1 ? UnitPluralDerivation.SINGULAR : UnitPluralDerivation.PLURAL
      )
      : ''
    return `${sign}${variance}${unitLabel === '_' ? '' : ` ${unitLabel}`}`
  }

  clearActiveLine(lineId: string, event: FocusEvent): void {
    const nextTarget = event.relatedTarget as Node | null
    if (nextTarget && (event.currentTarget as HTMLElement).contains(nextTarget)) return
    if (this.activeLineId() === lineId) this.activeLineId.set(null)
  }
}
