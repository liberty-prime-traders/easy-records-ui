import {Injectable} from '@angular/core'
import {BaseStore, createBaseStore} from '../../../util/base-api/base.store'
import {ModuleState} from './module-state.model'

@Injectable({providedIn: 'root'})
export class ModuleStore extends createBaseStore<ModuleState>() implements BaseStore<ModuleState> {
  readonly basePath = 'modules'
}
