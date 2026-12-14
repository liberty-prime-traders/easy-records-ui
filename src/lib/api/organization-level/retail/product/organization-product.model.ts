import {ProductDetail} from '../../../cross-tier/retail/product/product-detail.model'
import {Tag} from '../../core/tag/tag.model'
import {ProductBarcode} from '../product-barcode/product-barcode.model'

export interface OrganizationProduct extends ProductDetail {
  baseUnitId?: string
  activeTags?: TagSummary[]
  tagsToAdd?: string[]
  tagsToRemove?: string[]
  barcodeValues?: string[]
  persistedBarcodes?: ProductBarcode[] | null
}

export type TagSummary = Pick<Tag, 'id' | 'tagName'>
