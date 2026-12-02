import {computed, inject, Injectable} from '@angular/core'
import {EntityId} from '@ngrx/signals/entities'
import {Observable, of} from 'rxjs'
import {LocationModulesService} from '../../api/organization-level/core/module/location-modules.service'
import {ModuleStatus} from '../../api/organization-level/core/module/module-status.enum'
import {OrganizationModuleService} from '../../api/organization-level/core/module/module.service'
import {Module} from '../../api/platform-level/organization/module.enum'
import {NavigationScope} from '../../components/welcome/top-navigation/navigation-scope.model'
import {SessionContextService} from '../services/session-context.service'

@Injectable({providedIn: 'root'})
export class ModuleService {
  private readonly sessionContextService = inject(SessionContextService)
  private readonly organizationModuleService = inject(OrganizationModuleService)
  private readonly locationModulesService = inject(LocationModulesService)

  private readonly selectedLocationId = computed<EntityId | null>(() => {
    const inLocationScope = this.sessionContextService.selectedScope() === NavigationScope.LOCATION
    return inLocationScope ? this.sessionContextService.selectedLocation()?.id ?? null : null
  })

  // Null means not loaded yet; has() treats it as "no". Every organization module is listed, active or not, so an
  // empty list is an unloaded one.
  readonly modules = computed<Module[] | null>(() => {
    if (this.organizationModuleService.selectAll().length === 0) {
      return null
    }
    const organizationModules = this.organizationModuleService.activeModules()
    const locationId = this.selectedLocationId()
    if (locationId === null) {
      return organizationModules
    }
    const locationModules = this.locationModulesService.selectForId(locationId)?.modules
    if (!locationModules) {
      return null
    }
    const activeLocationModules = locationModules
      .filter(moduleState => moduleState.status === ModuleStatus.ACTIVE)
      .map(moduleState => moduleState.key)
    return [...organizationModules, ...activeLocationModules]
  })

  has(module: Module): boolean {
    return this.modules()?.includes(module) ?? false
  }

  ensureLoaded$(): Observable<void> {
    if (this.modules() !== null) {
      return of(undefined)
    }
    return new Observable<void>(subscriber => {
      const complete = () => {
        subscriber.next()
        subscriber.complete()
      }
      const loadLocationModules = () => {
        const locationId = this.selectedLocationId()
        if (locationId === null || this.locationModulesService.selectForId(locationId)) {
          complete()
          return
        }
        const locationSubscription = this.locationModulesService.refetchRequest({
          id: locationId,
          callbacks: {onSuccess: complete, onFail: complete}
        })
        if (!locationSubscription) {
          complete()
        }
      }
      if (this.organizationModuleService.selectAll().length > 0) {
        loadLocationModules()
        return
      }
      const organizationSubscription = this.organizationModuleService.refetch(
        undefined,
        {onSuccess: loadLocationModules, onFail: complete}
      )
      if (!organizationSubscription) {
        complete()
      }
      return () => organizationSubscription?.unsubscribe()
    })
  }
}
