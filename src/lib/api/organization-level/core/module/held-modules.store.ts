import {Injectable} from '@angular/core'
import {BaseStore, createBaseStore} from '../../../util/base-api/base.store'
import {HeldModules} from './held-modules.model'

@Injectable({providedIn: 'root'})
export class HeldModulesStore extends createBaseStore<HeldModules>() implements BaseStore<HeldModules> {
  readonly basePath = 'modules/held'
}
