import {PurchaseSession} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.model'
import {ZonedDatesService} from '../../../../../../utils/services/zoned-dates.service'
import {PurchaseSessionGeneralFieldsFormDefinition} from './purchase-session-general-fields-form.definition'
import {PurchaseSessionLineFormDefinition} from './purchase-session-line-form.definition'

export namespace PurchaseSessionFormDefinition {

  export interface PurchaseSessionFormModel {
    generalFields: PurchaseSessionGeneralFieldsFormDefinition.PurchaseSessionGeneralFieldsModel
    purchaseLines: PurchaseSessionLineFormDefinition.PurchaseSessionLineModel[]
  }

  export const createDefaultFormModel = (): PurchaseSessionFormModel => ({
    generalFields: PurchaseSessionGeneralFieldsFormDefinition.createDefaultFormModel(),
    purchaseLines: []
  })

  export const convertToFormModel = (
    session: PurchaseSession, zonedDatesService: ZonedDatesService
  ): PurchaseSessionFormModel => ({
    generalFields: PurchaseSessionGeneralFieldsFormDefinition.convertToFormModel(session, zonedDatesService),
    purchaseLines: PurchaseSessionLineFormDefinition.convertLinesToFormModel(session.lines)
  })
}
