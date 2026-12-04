import {computed, inject, Injectable, Signal} from '@angular/core'
import {MenuItem} from 'primeng/api'
import {Observable, of} from 'rxjs'
import {AccessRequirement, GatedMenuItem} from './access-requirement.model'
import {ModuleService} from './module.service'

@Injectable({providedIn: 'root'})
export class AccessRequirementService {
  private readonly moduleService = inject(ModuleService)

  isMet(accessRequirement?: AccessRequirement): boolean {
    if (!accessRequirement) {
      return true
    }
    const {allOf, anyOf} = accessRequirement
    const requiredModuleIsMissing = allOf.some(module => !this.moduleService.has(module))
    const noneOfAnyOfHeld = anyOf.length > 0 && !anyOf.some(module => this.moduleService.has(module))
    return !requiredModuleIsMissing && !noneOfAnyOfHeld
  }

  /** Resolves once what the requirement depends on is loaded, so a route guard never judges a half-loaded session. */
  whenReady$(accessRequirement: AccessRequirement): Observable<void> {
    if (accessRequirement.allOf.length === 0 && accessRequirement.anyOf.length === 0) {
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
