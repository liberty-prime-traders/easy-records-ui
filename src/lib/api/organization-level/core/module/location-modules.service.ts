import {Injectable} from '@angular/core'
import {EntityId} from '@ngrx/signals/entities'
import {Subscription} from 'rxjs'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {BaseService} from '../../../util/base-api/base.service'
import {Module} from '../../../platform-level/organization/module.enum'
import {LocationModules} from './location-modules.model'
import {LocationModulesStore} from './location-modules.store'

@Injectable({providedIn: 'root'})
export class LocationModulesService extends BaseService<LocationModules> {

  constructor(protected override readonly store: LocationModulesStore) {
    super(store)
  }

  fetchForLocation(locationId: EntityId): Subscription | undefined {
    return this.refetchRequest({id: locationId})
  }

  activate(locationId: EntityId, module: Module, callbacks?: ApiCallbacks<LocationModules>): Subscription {
    return this.postRequest({id: locationId, callbacks, config: {urlSuffix: `${module}/activate`}})
  }

  deactivate(locationId: EntityId, module: Module, callbacks?: ApiCallbacks<LocationModules>): Subscription {
    return this.postRequest({id: locationId, callbacks, config: {urlSuffix: `${module}/deactivate`}})
  }
}
