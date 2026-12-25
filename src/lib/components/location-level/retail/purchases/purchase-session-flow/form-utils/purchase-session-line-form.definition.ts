import {SessionIdentity} from '../../../../../../api/location-level/retail/sale_session/sale-session.model'
import {PurchaseSessionLine} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.model'

export namespace PurchaseSessionLineFormDefinition {

  export interface PurchaseSessionLineModel {
    identity: SessionIdentity
    rowKey: string
    locationProductId: string
    productLabel: string
    productActive: boolean
    baseUnitId: string
    unitId: string
    snapshotUnitId: string
    conversionFactor: number | null
    quantityOrdered: number
    unitCost: number
    lineTotal: number
    gridPriority: number
  }

  export const withLineTotalRecalculated = (line: PurchaseSessionLineModel): PurchaseSessionLineModel => ({
    ...line,
    lineTotal: line.quantityOrdered * line.unitCost
  })

  export const identityKey = (identity: SessionIdentity): string =>
    identity.id != null ? `id:${identity.id}` : `transient:${identity.transientId ?? ''}`

  export const convertLinesToFormModel = (lines: PurchaseSessionLine[]): PurchaseSessionLineModel[] =>
    lines.map((line, index) => ({
      identity: line.identity,
      rowKey: identityKey(line.identity),
      locationProductId: line.locationProductId as string,
      productLabel: line.productLabel,
      productActive: line.productActive,
      baseUnitId: line.baseUnitId as string,
      unitId: line.unitId as string,
      snapshotUnitId: line.unitId as string,
      conversionFactor: line.storageUnitsPerUserProvidedUnit,
      quantityOrdered: line.userProvidedQuantityOrdered,
      unitCost: line.unitCost,
      lineTotal: line.lineTotal,
      gridPriority: index
    }))
}
