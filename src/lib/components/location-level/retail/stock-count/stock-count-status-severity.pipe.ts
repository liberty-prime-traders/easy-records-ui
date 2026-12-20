import {Pipe, PipeTransform} from '@angular/core'
import {StockCountStatus} from '../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {LibertySeverity} from '../../../../utils/types/severity'

@Pipe({name: 'stockCountStatusSeverity', standalone: true})
export class StockCountStatusSeverityPipe implements PipeTransform {
  transform(status?: StockCountStatus): LibertySeverity {
    switch (status) {
      case StockCountStatus.DRAFT:
        return LibertySeverity.SECONDARY
      case StockCountStatus.OPEN:
        return LibertySeverity.SUCCESS
      case StockCountStatus.REVIEW:
        return LibertySeverity.WARN
      case StockCountStatus.CLOSING:
        return LibertySeverity.CONTRAST
      case StockCountStatus.CLOSED:
        return LibertySeverity.INFO
      default:
        return LibertySeverity.SECONDARY
    }
  }
}
