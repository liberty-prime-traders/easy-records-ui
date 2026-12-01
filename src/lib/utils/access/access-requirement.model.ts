import {MenuItem} from 'primeng/api'
import {Module} from '../../api/platform-level/organization/module.enum'
import {Feature} from '../../api/platform-level/platform-feature/feature.enum'

/**
 * Every non-empty list must hold: all `features` active and all `modules` held by the selected location, or by the
 * selected organization when no location is selected. An empty list requires nothing.
 */
export interface AccessRequirement {
  features: Feature[]
  modules: Module[]
}

export function accessRequirement(requirement: Partial<AccessRequirement>): AccessRequirement {
  return {features: [], modules: [], ...requirement}
}

export interface GatedMenuItem extends MenuItem {
  requires?: AccessRequirement
  items?: GatedMenuItem[]
}

// The server resolves modules, so selling already implies retail and a client tests one module.
export const RETAIL_REQUIRED: AccessRequirement = accessRequirement({modules: [Module.RETAIL]})

export const SELLING_REQUIRED: AccessRequirement = accessRequirement({modules: [Module.SELLING]})

export const CHART_OF_ACCOUNTS_REQUIRED: AccessRequirement = accessRequirement({features: [Feature.CHART_OF_ACCOUNTS]})

export const TAX_CONFIGURATION_REQUIRED: AccessRequirement = accessRequirement({features: [Feature.TAX_CONFIGURATION]})
