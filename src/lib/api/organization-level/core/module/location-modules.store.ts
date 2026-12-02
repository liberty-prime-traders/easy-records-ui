import {Injectable} from '@angular/core'
import {BaseStore, createBaseStore} from '../../../util/base-api/base.store'
import {LocationModules} from './location-modules.model'

@Injectable({providedIn: 'root'})
export class LocationModulesStore extends createBaseStore<LocationModules>() implements BaseStore<LocationModules> {
  readonly basePath = 'modules/locations'
}
