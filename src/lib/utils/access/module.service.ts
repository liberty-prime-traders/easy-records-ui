import {computed, inject, Injectable} from '@angular/core'
import {Observable, of} from 'rxjs'
import {LocationService} from '../../api/organization-level/core/location/location.service'
import {Module} from '../../api/platform-level/organization/module.enum'
import {OrganizationService} from '../../api/platform-level/organization/organization.service'
import {NavigationScope} from '../../components/welcome/top-navigation/navigation-scope.model'
import {SessionContextService} from '../services/session-context.service'

@Injectable({providedIn: 'root'})
export class ModuleService {
  private readonly sessionContextService = inject(SessionContextService)
  private readonly locationService = inject(LocationService)
  private readonly organizationService = inject(OrganizationService)

  private readonly inLocationScope = computed(() =>
    this.sessionContextService.selectedScope() === NavigationScope.LOCATION
    && this.sessionContextService.selectedLocation() !== null
  )

  // Read only from the fetched lists: the selected ones are restored from local storage and can be stale.
  // Null means not loaded yet; has() treats it as "no".
  readonly modules = computed<Module[] | null>(() => {
    if (this.inLocationScope()) {
      const selectedLocationId = this.sessionContextService.selectedLocation()?.id
      return this.locationService.selectAll().find(location => location.id === selectedLocationId)?.modules ?? null
    }
    const selectedOrganizationId = this.sessionContextService.selectedOrganization()?.id
    return this.organizationService.selectAll().find(organization => organization.id === selectedOrganizationId)
      ?.modules ?? null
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
      const callbacks = {onSuccess: complete, onFail: complete}
      const subscription = this.inLocationScope()
        ? this.locationService.refetch(undefined, callbacks)
        : this.organizationService.refetch(undefined, callbacks)
      if (!subscription) {
        complete()
      }
      return () => subscription?.unsubscribe()
    })
  }
}
