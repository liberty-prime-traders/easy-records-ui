import {computed, Injectable} from '@angular/core'
import {Subscription} from 'rxjs'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {BaseService} from '../../../util/base-api/base.service'
import {Module} from '../../../platform-level/organization/module.enum'
import {ModuleState} from './module-state.model'
import {ModuleStatus} from './module-status.enum'
import {ModuleStore} from './module.store'

@Injectable({providedIn: 'root'})
export class OrganizationModuleService extends BaseService<ModuleState> {

  readonly activeModules = computed(() => this.selectAll()
    .filter(moduleState => moduleState.status === ModuleStatus.ACTIVE)
    .map(moduleState => moduleState.key)
  )

  constructor(protected override readonly store: ModuleStore) {
    super(store)
  }

  isActive(module: Module): boolean {
    return this.activeModules().includes(module)
  }

  activate(module: Module, callbacks?: ApiCallbacks<ModuleState>): Subscription {
    return this.postRequest({callbacks, config: {urlSuffix: `${module}/activate`}})
  }

  deactivate(module: Module, callbacks?: ApiCallbacks<ModuleState>): Subscription {
    return this.postRequest({callbacks, config: {urlSuffix: `${module}/deactivate`}})
  }
}
