import {Purchase} from '../../../../../../api/location-level/retail/purchase/purchase.model'
import {PurchaseSession} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.model'
import {ZonedDatesService} from '../../../../../../utils/services/zoned-dates.service'
import {PurchaseGeneralFieldsFormDefinition} from './purchase-general-fields-form.definition'
import {PurchaseLineFormDefinition} from './purchase-line-form.definition'

export namespace PurchaseFormDefinition {

  export interface PurchaseFormModel {
    generalFields: PurchaseGeneralFieldsFormDefinition.PurchaseGeneralFieldsModel
    purchaseLines: PurchaseLineFormDefinition.PurchaseLineModel[]
  }

  export const createDefaultPurchaseFormModel = (): PurchaseFormModel => ({
    generalFields: PurchaseGeneralFieldsFormDefinition.createDefaultPurchaseGeneralFieldsFormModel(),
    purchaseLines: []
  })

  export const convertToFormModel = (
    purchase: Purchase | null, zonedDatesService: ZonedDatesService
  ): PurchaseFormModel => ({
    generalFields: PurchaseGeneralFieldsFormDefinition.convertToFormModel(purchase, zonedDatesService),
    purchaseLines: PurchaseLineFormDefinition.convertLinesToFormModel(purchase?.lines ?? [])
  })

  export const convertSessionToFormModel = (
    session: PurchaseSession, zonedDatesService: ZonedDatesService
  ): PurchaseFormModel => ({
    generalFields: PurchaseGeneralFieldsFormDefinition.convertSessionToFormModel(session, zonedDatesService),
    purchaseLines: PurchaseLineFormDefinition.convertSessionLinesToFormModel(session.lines)
  })

  export const convertToBackendModel = (
    formValue: PurchaseFormModel, removedLineIds: string[], zonedDatesService: ZonedDatesService
  ): Partial<Purchase> => {
    const purchaseLines = Array.from(formValue.purchaseLines.values())
    const linesToAdd = purchaseLines.filter(l => !l.id)
    const linesToUpdate = purchaseLines.filter(l => l.id)
    return  {
      ...PurchaseGeneralFieldsFormDefinition.convertToBackendModel(formValue.generalFields, zonedDatesService),
      linesToAdd: PurchaseLineFormDefinition.convertLinesToBackendModel(linesToAdd),
      linesToUpdate: PurchaseLineFormDefinition.convertLinesToBackendModel(linesToUpdate),
      linesToRemove: removedLineIds
    }
  }
}
