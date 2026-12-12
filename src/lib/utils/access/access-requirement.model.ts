import {MenuItem} from 'primeng/api'
import {Module} from '../../api/platform-level/organization/module.enum'

/**
 * Every module in `allOf` must be held, and, when `anyOf` is not empty, at least one module of it as well. Modules are
 * held by the selected location, or by the selected organization when no location is selected.
 */
export interface AccessRequirement {
  allOf: Module[]
  anyOf: Module[]
}

export function accessRequirement(requirement: Partial<AccessRequirement>): AccessRequirement {
  return {allOf: [], anyOf: [], ...requirement}
}

export interface GatedMenuItem extends MenuItem {
  requires?: AccessRequirement
  items?: GatedMenuItem[]
}

export const ACCOUNTING_REQUIRED: AccessRequirement = accessRequirement({allOf: [Module.ACCOUNTING]})

export const TAXES_REQUIRED: AccessRequirement = accessRequirement({allOf: [Module.TAXES]})

export const LOANS_REQUIRED: AccessRequirement = accessRequirement({allOf: [Module.LOANS]})

export const INVENTORY_MANAGEMENT_REQUIRED: AccessRequirement = accessRequirement({
  allOf: [Module.INVENTORY_MANAGEMENT]
})

export const PRICING_REQUIRED: AccessRequirement = accessRequirement({
  anyOf: [Module.SALES, Module.INVENTORY_MANAGEMENT]
})

export const SALES_REQUIRED: AccessRequirement = accessRequirement({allOf: [Module.SALES]})

export const PAYMENTS_REPORT_REQUIRED: AccessRequirement = accessRequirement({
  anyOf: [Module.SALES, Module.INVENTORY_MANAGEMENT, Module.RENTAL_MANAGEMENT]
})
