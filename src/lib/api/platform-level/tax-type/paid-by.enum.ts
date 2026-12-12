export type PaidBy = 'PAYER' | 'BUSINESS'

export const PaidByOptions: {label: string, value: PaidBy}[] = [
  {label: 'Payer', value: 'PAYER'},
  {label: 'Business', value: 'BUSINESS'}
]
