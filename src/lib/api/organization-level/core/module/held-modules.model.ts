import {BaseModel} from '../../../util/base-api/base.model'
import {Module} from '../../../platform-level/organization/module.enum'

export type HeldModuleFlags = Partial<Record<Module, boolean>>

export interface HeldModules extends BaseModel {
  organization: HeldModuleFlags
  locations: Record<string, HeldModuleFlags>
}
