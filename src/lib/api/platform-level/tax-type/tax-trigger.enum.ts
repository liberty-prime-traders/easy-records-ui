export enum TaxTrigger {
  SALE = 'SALE',
  DELIVERY = 'DELIVERY'
}

export interface TaxTriggerOption {
  value: TaxTrigger
  label: string
  chargesSomeone: boolean
}

export const TaxTriggerOptions: TaxTriggerOption[] = [
  {value: TaxTrigger.SALE, label: 'Sale (Sales module)', chargesSomeone: true},
  {value: TaxTrigger.DELIVERY, label: 'Delivery (Inventory module)', chargesSomeone: false}
]

export const chargesSomeone = (trigger: TaxTrigger | '' | undefined): boolean =>
  TaxTriggerOptions.find(option => option.value === trigger)?.chargesSomeone ?? false
