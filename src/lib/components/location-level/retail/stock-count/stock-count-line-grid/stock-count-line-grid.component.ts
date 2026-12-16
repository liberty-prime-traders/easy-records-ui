import {AsyncPipe} from '@angular/common'
import {Component, inject, input, output} from '@angular/core'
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
import {ProductLabelPipe} from '../../../../../utils/pipes/product-label.pipe'
import {ScreenSizeService} from '../../../../../utils/services/screen-size.service'
import {SelectItem, toSelectItems} from '../../../../../utils/types/select-item.type'

@Component({
  selector: 'esr-stock-count-line-grid',
  templateUrl: 'stock-count-line-grid.component.html',
  imports: [AsyncPipe, FormsModule, InputNumber, ProductLabelPipe, Select, TableModule, UnitDescriptionPipe]
})
export class StockCountLineGridComponent {
  private readonly unitConversionGraphService = inject(UnitConversionGraphService)
  private readonly screenSizeService = inject(ScreenSizeService)

  readonly count = input.required<StockCount>()
  readonly productMap = input.required<Map<string, LocationProduct>>()
  readonly lineUnitChange = output<{line: StockCountLine, unitId: string}>()
  readonly lineQuantityBlur = output<StockCountLine>()
  readonly isMobileNavigation$ = this.screenSizeService.isMobileNavigation$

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
}
