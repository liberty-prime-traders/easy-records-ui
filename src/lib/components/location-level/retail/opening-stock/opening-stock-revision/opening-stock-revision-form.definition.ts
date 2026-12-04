import {min, required, schema} from '@angular/forms/signals'
import {LocationProduct} from '../../../../../api/location-level/retail/location-product/location-product.model'
import {
  OpeningStockRevisionRequest
} from '../../../../../api/location-level/retail/opening-stock-revision/opening-stock-revision-request.model'

export namespace OpeningStockRevisionFormDefinition {

  export interface OpeningStockRevisionFormModel {
    quantity: number | null
    unitId: string
    unitCost: number | null
    costUnitId: string
    reason: string
  }

  export const fieldMap = new Map<keyof OpeningStockRevisionFormModel, string>([
    ['quantity', 'New Quantity'],
    ['unitId', 'Unit'],
    ['unitCost', 'New Unit Cost'],
    ['costUnitId', 'Cost Unit'],
    ['reason', 'Reason']
  ])

  export const openingStockRevisionFormSchema = schema<OpeningStockRevisionFormModel>((path) => {
    required(path.unitId)
    required(path.quantity)
    min(path.quantity, 0)
    required(path.costUnitId)
    required(path.unitCost)
    min(path.unitCost, 0)
    required(path.reason)
  })

  export const createDefault = (product: LocationProduct): OpeningStockRevisionFormModel => ({
    quantity: null,
    unitId: product.baseUnitId,
    unitCost: null,
    costUnitId: product.baseUnitId,
    reason: ''
  })

  export const toRequest = (
    product: LocationProduct, formValue: OpeningStockRevisionFormModel
  ): OpeningStockRevisionRequest => ({
    openingStockId: product.openingStockId!,
    quantity: formValue.quantity!,
    quantityUnitId: formValue.unitId,
    unitCost: formValue.unitCost!,
    costUnitId: formValue.costUnitId,
    reason: formValue.reason.trim()
  })
}
