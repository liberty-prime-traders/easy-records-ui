export enum TaxCategory {
  STANDARD = 'STANDARD',
  REDUCED = 'REDUCED',
  ZERO_RATED = 'ZERO_RATED',
  EXEMPT = 'EXEMPT'
}

export interface TaxCategoryOption {
  label: string
  value: TaxCategory
}

export const TaxCategoryOptions: TaxCategoryOption[] = [
  {label: 'Standard', value: TaxCategory.STANDARD},
  {label: 'Reduced', value: TaxCategory.REDUCED},
  {label: '0% (zero-rated)', value: TaxCategory.ZERO_RATED},
  {label: 'Exempt (no tax)', value: TaxCategory.EXEMPT}
]

export const taxCategoryOptionsFor = (supportedTaxCategories: TaxCategory[]): TaxCategoryOption[] =>
  supportedTaxCategories.length === 0
    ? TaxCategoryOptions
    : TaxCategoryOptions.filter(option => supportedTaxCategories.includes(option.value))
