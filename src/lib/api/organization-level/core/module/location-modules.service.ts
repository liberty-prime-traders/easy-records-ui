import {inject, Injectable} from '@angular/core'
import {EntityId} from '@ngrx/signals/entities'
import {Subscription} from 'rxjs'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {BaseService} from '../../../util/base-api/base.service'
import {Module} from '../../../platform-level/organization/module.enum'
import {HeldModulesService} from './held-modules.service'
import {LocationModules} from './location-modules.model'
import {LocationModulesStore} from './location-modules.store'

@Injectable({providedIn: 'root'})
export class LocationModulesService extends BaseService<LocationModules> {
  private readonly heldModulesService = inject(HeldModulesService)

  constructor(protected override readonly store: LocationModulesStore) {
    super(store)
  }

  fetchForLocation(locationId: EntityId): Subscription | undefined {
    return this.refetchRequest({id: locationId})
  }

  activate(locationId: EntityId, module: Module, callbacks?: ApiCallbacks<LocationModules>): Subscription {
    return this.postRequest({
      id: locationId,
      callbacks: this.refreshingHeldModules(callbacks),
      config: {urlSuffix: `${module}/activate`}
    })
  }

  deactivate(locationId: EntityId, module: Module, callbacks?: ApiCallbacks<LocationModules>): Subscription {
    return this.postRequest({
      id: locationId,
      callbacks: this.refreshingHeldModules(callbacks),
      config: {urlSuffix: `${module}/deactivate`}
    })
  }

  private refreshingHeldModules(callbacks?: ApiCallbacks<LocationModules>): ApiCallbacks<LocationModules> {
    return this.applyInternalCallBacks({onSuccess: () => this.heldModulesService.refresh()}, callbacks)
  }
}
