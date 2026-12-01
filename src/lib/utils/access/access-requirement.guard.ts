import {inject} from '@angular/core'
import {CanActivateFn, Route, Router} from '@angular/router'
import {map} from 'rxjs/operators'
import {AccessRequirement} from './access-requirement.model'
import {AccessRequirementService} from './access-requirement.service'

export const ACCESS_DENIED_PATH = 'access-denied'

const ACCESS_REQUIREMENT_DATA_KEY = 'accessRequirement'
const ACCESS_DENIED_REDIRECT_DATA_KEY = 'accessDeniedRedirect'

const accessRequirementGuard: CanActivateFn = activatedRouteSnapshot => {
  const accessRequirement = activatedRouteSnapshot.data[ACCESS_REQUIREMENT_DATA_KEY] as AccessRequirement
  const accessDeniedRedirect = activatedRouteSnapshot.data[ACCESS_DENIED_REDIRECT_DATA_KEY] as string
  const accessRequirementService = inject(AccessRequirementService)
  const router = inject(Router)
  return accessRequirementService.whenReady$(accessRequirement).pipe(
    map(() => accessRequirementService.isMet(accessRequirement) ? true : router.parseUrl(accessDeniedRedirect))
  )
}

/** Spread into a route: `{path: 'sales', component: SalesComponent, ...requiring(SELLING_REQUIRED)}`. */
export function requiring(
  accessRequirement: AccessRequirement,
  accessDeniedRedirect = `/${ACCESS_DENIED_PATH}`
): Pick<Route, 'data' | 'canActivate'> {
  return {
    data: {
      [ACCESS_REQUIREMENT_DATA_KEY]: accessRequirement,
      [ACCESS_DENIED_REDIRECT_DATA_KEY]: accessDeniedRedirect
    },
    canActivate: [accessRequirementGuard]
  }
}
