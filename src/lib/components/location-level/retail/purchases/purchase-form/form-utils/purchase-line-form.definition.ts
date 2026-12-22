import {ProductForPurchase} from '../../../../../../api/location-level/retail/product-lookup/product-for-purchase.model'
import {PurchaseLine} from '../../../../../../api/location-level/retail/purchase/purchase.model'

export namespace PurchaseLineFormDefinition {

  export interface PurchaseLineModel {
    id: string
    locationProductId: string
    referenceNumber: string
    productGroupName: string
    productName: string
    baseUnitId: string
    unitId: string
    snapshotUnitId: string
    conversionFactor: number | null
    quantityOrdered: number
    unitCost: number
    lineTotal: number,
    quantityNetOrdered: number
    quantityDelivered: number
    quantityDeliveredBreakdown: string
    quantityPendingDelivery: number
    quantityThatCanBeCanceled: number
    quantityPendingDeliveryBreakdown: string
    quantityCanceled: number
    cancelUnitId: string
    quantityCanceledBreakdown: string
    canceledWithoutSingleDelivery: boolean
    gridPriority: number
  }

  export const createFromProduct = (product: ProductForPurchase, gridPriority: number): PurchaseLineModel => {
    return  {
      id: '',
      locationProductId: product.id as string,
      referenceNumber: product.referenceNumber ?? '',
      productName: product.productName ?? '',
      productGroupName: product.productGroupName ?? '',
      baseUnitId: product.baseUnitId ?? '',
      unitId: product.baseUnitId ?? '',
      quantityOrdered: 1,
      unitCost: product.lastPurchasePrice ?? 0,
      lineTotal: 0,
      conversionFactor: null,
      snapshotUnitId: '',
      quantityNetOrdered: 1,
      quantityDelivered: 0,
      quantityDeliveredBreakdown: '',
      quantityPendingDelivery: 1,
      quantityPendingDeliveryBreakdown: '',
      quantityCanceled: 0,
      cancelUnitId: product.baseUnitId ?? '',
      quantityCanceledBreakdown: '',
      canceledWithoutSingleDelivery: false,
      quantityThatCanBeCanceled: 0,
      gridPriority: gridPriority
    }
  }

  export const withQuantitiesRecalculated = (line: PurchaseLineModel): PurchaseLineModel => {
    const quantityNetOrdered = line.quantityOrdered - (line.quantityCanceled ?? 0)
    const quantityPendingDelivery = quantityNetOrdered - (line.quantityDelivered ?? 0)
    return {
      ...line,
      quantityNetOrdered,
      quantityPendingDelivery,
      canceledWithoutSingleDelivery: quantityPendingDelivery + (line.quantityDelivered ?? 0) === 0,
      lineTotal: quantityNetOrdered * line.unitCost
    }
  }

  export const convertLinesToFormModel = (lines: Partial<PurchaseLine>[]): PurchaseLineModel[] =>
    lines.map(line => ({
      id: line.id as string ?? '',
      referenceNumber: line.locationProduct?.referenceNumber ?? '',
      locationProductId: line.locationProduct?.id as string ?? '',
      productGroupName: line.locationProduct?.productGroupName ?? '',
      productName: line.locationProduct?.productName ?? '',
      baseUnitId: line.locationProduct?.baseUnitId ?? '',
      unitId: line.unitId ?? '',
      snapshotUnitId: line.unitId ?? '',
      conversionFactor: line.conversionFactor ?? null,
      quantityOrdered: line.quantityOrdered ?? 0,
      unitCost: line.unitCost ?? line.lastPurchasePrice ?? 0,
      lineTotal: line.lineTotal ?? 0,
      quantityNetOrdered: line.quantityNetOrdered ?? 0,
      quantityDelivered: line.quantityDelivered ?? 0,
      quantityDeliveredBreakdown: line.quantityDeliveredBreakdown ?? '',
      quantityCanceled: line.quantityCanceled ?? 0,
      cancelUnitId: line.unitId ?? '',
      quantityPendingDelivery: line.quantityPendingDelivery ?? 0,
      quantityPendingDeliveryBreakdown: line.quantityPendingDeliveryBreakdown ?? '',
      quantityCanceledBreakdown: line.quantityCanceledBreakdown ?? '',
      canceledWithoutSingleDelivery: (line.quantityPendingDelivery ?? 0) + (line.quantityDelivered ?? 0) === 0,
      quantityThatCanBeCanceled: (line.quantityOrdered ?? 0) - (line.quantityDelivered ?? 0),
      gridPriority: 0
    }))

  export const convertLinesToBackendModel = (lines: PurchaseLineModel[]): Partial<PurchaseLine>[] =>
    lines.map(line => {
      return  {
        id: line.id,
        locationProductId: line.locationProductId,
        quantityOrdered: line.quantityOrdered,
        unitCost: line.unitCost,
        unitId: line.unitId
      }
    })
}
