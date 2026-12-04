import {EntityId} from '@ngrx/signals/entities'
import {BaseModel} from '../../../util/base-api/base.model'
import {Module} from '../../../platform-level/organization/module.enum'
import {ModuleRemovalPolicy} from './module-removal-policy.enum'
import {ModuleStatus} from './module-status.enum'

export interface ModuleRequirement {
  key: Module
  name: string
  active: boolean
}

export interface ModuleDependent {
  key: Module
  name: string
  locationId?: EntityId
  locationName?: string
}

export interface ModuleGrantPeriod {
  grantedAt: string
  grantedBy: string
  revokedAt?: string
  revokedBy?: string
}

export interface ModuleState extends BaseModel {
  key: Module
  name: string
  description: string
  removal: ModuleRemovalPolicy
  status: ModuleStatus
  lastChangedAt?: string
  lastChangedBy?: string
  canActivate: boolean
  canDeactivate: boolean
  blockedReason?: string
  requires: ModuleRequirement[]
  requiredBy: ModuleDependent[]
  history: ModuleGrantPeriod[]
}
