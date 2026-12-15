import {computed, inject, Injectable} from '@angular/core'
import {EntityId} from '@ngrx/signals/entities'
import {Observable} from 'rxjs'
import {HeldModulesService} from '../../api/organization-level/core/module/held-modules.service'
import {Module} from '../../api/platform-level/organization/module.enum'
import {NavigationScope} from '../../components/welcome/top-navigation/navigation-scope.model'
import {SessionContextService} from '../services/session-context.service'

@Injectable({providedIn: 'root'})
export class ModuleService {
  private readonly sessionContextService = inject(SessionContextService)
  private readonly heldModulesService = inject(HeldModulesService)

  private readonly selectedLocationId = computed<EntityId | null>(() => {
    const inLocationScope = this.sessionContextService.selectedScope() === NavigationScope.LOCATION
    return inLocationScope ? this.sessionContextService.selectedLocation()?.id ?? null : null
  })

  has(module: Module): boolean {
    const heldModules = this.heldModulesService.heldModules()
    if (heldModules?.organization[module] === true) {
      return true
    }
    const locationId = this.selectedLocationId()
    return locationId !== null && heldModules?.locations[String(locationId)]?.[module] === true
  }

  isHeldAtAnyLocation(module: Module): boolean {
    const locations = this.heldModulesService.heldModules()?.locations ?? {}
    return Object.values(locations).some(locationModules => locationModules[module] === true)
  }

  ensureLoaded$(): Observable<void> {
    return this.heldModulesService.ensureLoaded$()
  }
}
