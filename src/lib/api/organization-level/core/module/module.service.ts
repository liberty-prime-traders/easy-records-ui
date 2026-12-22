import {inject, Injectable} from '@angular/core'
import {Subscription} from 'rxjs'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {BaseService} from '../../../util/base-api/base.service'
import {Module} from '../../../platform-level/organization/module.enum'
import {HeldModulesService} from './held-modules.service'
import {ModuleState} from './module-state.model'
import {ModuleStore} from './module.store'

@Injectable({providedIn: 'root'})
export class OrganizationModuleService extends BaseService<ModuleState> {
  private readonly heldModulesService = inject(HeldModulesService)
  constructor(protected override readonly store: ModuleStore) {
    super(store)
  }

  activate(module: Module, callbacks?: ApiCallbacks<ModuleState>): Subscription {
    return this.postRequest({
      callbacks: this.refreshingHeldModules(callbacks),
      config: {urlSuffix: `${module}/activate`}
    })
  }

  deactivate(module: Module, callbacks?: ApiCallbacks<ModuleState>): Subscription {
    return this.postRequest({
      callbacks: this.refreshingHeldModules(callbacks),
      config: {urlSuffix: `${module}/deactivate`}
    })
  }

  private refreshingHeldModules(callbacks?: ApiCallbacks<ModuleState>): ApiCallbacks<ModuleState> {
    return this.applyInternalCallBacks({onSuccess: () => this.heldModulesService.refresh()}, callbacks)
  }
}
