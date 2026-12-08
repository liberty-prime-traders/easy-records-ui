import {BaseModel} from '../../../util/base-api/base.model'
import {BarcodeType} from './barcode-type.enum'

export interface ProductBarcode extends BaseModel {
  orgProductId: string
  barcodeValue: string
  barcodeType: BarcodeType
  createdOn: string
  endOn?: string | null
}
