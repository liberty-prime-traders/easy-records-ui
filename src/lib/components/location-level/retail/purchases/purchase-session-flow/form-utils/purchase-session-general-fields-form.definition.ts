import {disabled, required, schema} from '@angular/forms/signals'
import {PurchaseSession} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.model'
import {PurchaseStatus} from '../../../../../../api/location-level/retail/purchase/purchase-status.enum'
import {ZonedDatesService} from '../../../../../../utils/services/zoned-dates.service'

export namespace PurchaseSessionGeneralFieldsFormDefinition {
  export interface PurchaseSessionGeneralFieldsModel {
    id: string
    referenceNumber: string
    supplierId: string
    supplierName: string
    dateOrdered: Date | null
    orderedBy: string
    orderedById: string
    notes: string
    purchaseStatus: PurchaseStatus
    createdBy: string
    orderedTotal: number
    sessionStarted: boolean
  }

  export const fieldMap = new Map<keyof PurchaseSessionGeneralFieldsModel, string>([
    ['supplierId', 'Supplier'],
    ['dateOrdered', 'Date Ordered'],
    ['orderedBy', 'Ordered By'],
    ['notes', 'Notes']
  ])

  export const createDefaultFormModel = (): PurchaseSessionGeneralFieldsModel => ({
    id: '',
    referenceNumber: '',
    supplierId: '',
    supplierName: '',
    dateOrdered: null,
    orderedBy: '',
    orderedById: '',
    notes: '',
    purchaseStatus: PurchaseStatus.DRAFT,
    createdBy: '',
    orderedTotal: 0,
    sessionStarted: false
  })

  export const formSchema = schema<PurchaseSessionGeneralFieldsModel>((path) => {
    required(path.supplierId)

    // The first supplier choice starts the session, so the other fields wait for it
    disabled(path.dateOrdered, {when: ({valueOf}) => !valueOf(path.sessionStarted)})
    disabled(path.orderedById, {when: ({valueOf}) => !valueOf(path.sessionStarted)})
  })

  export const convertToFormModel = (
    session: PurchaseSession, zonedDatesService: ZonedDatesService
  ): PurchaseSessionGeneralFieldsModel => ({
    id: session.purchaseId ? String(session.purchaseId) : '',
    referenceNumber: session.referenceNumber ?? '',
    supplierId: session.header.supplierId != null ? String(session.header.supplierId) : '',
    supplierName: session.header.supplierName ?? '',
    dateOrdered: session.header.dateOrdered
      ? zonedDatesService.serverInstantToPickerDate(session.header.dateOrdered)
      : null,
    orderedBy: session.header.orderedBy ?? '',
    orderedById: session.header.orderedById ? String(session.header.orderedById) : '',
    notes: session.header.notes ?? '',
    purchaseStatus: session.purchaseStatus,
    createdBy: session.createdBy,
    orderedTotal: session.orderedTotal,
    sessionStarted: !!session.id
  })
}
