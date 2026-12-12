import {required, schema} from '@angular/forms/signals'
import {PaidBy} from '../../../../api/platform-level/tax-type/paid-by.enum'
import {TaxTrigger, chargesSomeone} from '../../../../api/platform-level/tax-type/tax-trigger.enum'
import {TaxTypeTrigger} from '../../../../api/platform-level/tax-type-trigger/tax-type-trigger.model'
import {toLocaleDateString} from '../../../../utils/dates'

export namespace TaxTypeTriggerAddFormDefinition {
  export interface TaxTypeTriggerAddFormModel {
    taxTypeId: string
    trigger: TaxTrigger | ''
    paidBy: PaidBy | null
    startDate: Date | null
    endDate: Date | null
  }

  export const fieldMap = new Map<keyof TaxTypeTriggerAddFormModel, string>([
    ['taxTypeId', 'Tax Type'],
    ['trigger', 'Trigger'],
    ['paidBy', 'Who pays'],
    ['startDate', 'Start Date'],
    ['endDate', 'End Date']
  ])

  export const defaultFormModel: TaxTypeTriggerAddFormModel = {
    taxTypeId: '',
    trigger: '',
    paidBy: null,
    startDate: null,
    endDate: null
  }

  export const formSchema = schema<TaxTypeTriggerAddFormModel>((path) => {
    required(path.taxTypeId)
    required(path.trigger)
    required(path.paidBy, {when: ({valueOf}) => chargesSomeone(valueOf(path.trigger))})
    required(path.startDate)
  })

  export const convertToBackendModel = (formValue: TaxTypeTriggerAddFormModel): Partial<TaxTypeTrigger> => ({
    taxTypeId: formValue.taxTypeId,
    trigger: formValue.trigger as TaxTrigger,
    paidBy: chargesSomeone(formValue.trigger) ? formValue.paidBy : null,
    startDate: toLocaleDateString(formValue.startDate) || undefined,
    endDate: toLocaleDateString(formValue.endDate) || null
  })
}
