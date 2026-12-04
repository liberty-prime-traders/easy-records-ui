import {BaseModel} from '../../../util/base-api/base.model'
import {Module} from '../../../platform-level/organization/module.enum'
import {ModuleState} from './module-state.model'

export interface ModuleSummary {
  key: Module
  name: string
}

export interface LocationModules extends BaseModel {
  modules: ModuleState[]
  organizationModules: ModuleSummary[]
}
