import {computed, inject, Injectable, Signal} from '@angular/core'
import {MenuItem} from 'primeng/api'
import {Observable, of} from 'rxjs'
import {OrgFeatureService} from '../../api/organization-level/core/org-feature/org-feature.service'
import {AccessRequirement, GatedMenuItem} from './access-requirement.model'
import {ModuleService} from './module.service'

@Injectable({providedIn: 'root'})
export class AccessRequirementService {
  private readonly orgFeatureService = inject(OrgFeatureService)
  private readonly moduleService = inject(ModuleService)

  isMet(accessRequirement?: AccessRequirement): boolean {
    if (!accessRequirement) {
      return true
    }
    const {features, modules} = accessRequirement
    const featureIsMissing = features.some(feature => !this.orgFeatureService.isActive(feature))
    const moduleIsMissing = modules.some(module => !this.moduleService.has(module))
    return !featureIsMissing && !moduleIsMissing
  }

  /** Resolves once what the requirement depends on is loaded, so a route guard never judges a half-loaded session. */
  whenReady$(accessRequirement: AccessRequirement): Observable<void> {
    if (accessRequirement.modules.length === 0) {
      return of(undefined)
    }
    return this.moduleService.ensureLoaded$()
  }

  visibleMenu(gatedMenuItems: Signal<GatedMenuItem[]>): Signal<MenuItem[]> {
    return computed(() => this.keepMetMenuItems(gatedMenuItems()))
  }

  private keepMetMenuItems(gatedMenuItems: GatedMenuItem[]): MenuItem[] {
    return gatedMenuItems
      .filter(gatedMenuItem => this.isMet(gatedMenuItem.requires))
      .map(gatedMenuItem => {
        if (!gatedMenuItem.items) {
          return gatedMenuItem
        }
        return {...gatedMenuItem, items: this.keepMetMenuItems(gatedMenuItem.items)}
      })
      .filter(menuItem => !menuItem.items || menuItem.items.length > 0)
  }
}
