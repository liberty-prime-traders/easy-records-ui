import {BaseModel} from '../../util/base-api/base.model'
import {PaidBy} from '../tax-type/paid-by.enum'
import {TaxTrigger} from '../tax-type/tax-trigger.enum'

export type TaxTypeTriggerStatus = 'UPCOMING' | 'ACTIVE' | 'ENDED'

export interface TaxTypeTrigger extends BaseModel {
  taxTypeId: string
  taxTypeName?: string
  trigger: TaxTrigger
  owningModule?: string
  chargesSomeone?: boolean
  paidBy: PaidBy | null
  startDate: string
  endDate: string | null
  status?: TaxTypeTriggerStatus
}
