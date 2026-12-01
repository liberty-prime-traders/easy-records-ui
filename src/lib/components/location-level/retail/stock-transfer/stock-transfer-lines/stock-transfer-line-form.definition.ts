import {min, schema} from '@angular/forms/signals'
import {ReconciledTransferLine} from '../../../../../api/location-level/retail/stock-transfer/reconciled-transfer-line.model'
import {StockTransferLineUpdateRequest} from '../../../../../api/location-level/retail/stock-transfer/stock-transfer-requests.model'

export namespace StockTransferLineFormDefinition {
  export interface StockTransferLineFormModel extends ReconciledTransferLine {
    snapshotQuantity: number
    snapshotUnitId: string
  }

  export const lineSchema = schema<StockTransferLineFormModel>((path) => {
    min(path.quantity, 0)
  })

  export const mapLines = (lines: ReconciledTransferLine[]): StockTransferLineFormModel[] =>
    lines.map(line => ({
      ...line,
      snapshotQuantity: line.quantity,
      snapshotUnitId: line.unitId
    }))

  export const hasChanged = (line: StockTransferLineFormModel): boolean =>
    line.quantity !== line.snapshotQuantity || line.unitId !== line.snapshotUnitId

  export const toUpdateRequest = (line: StockTransferLineFormModel): StockTransferLineUpdateRequest => ({
    lineRef: line.dispatchLineReferenceNumber,
    quantityDispatched: line.quantity,
    unitId: line.unitId
  })
}
