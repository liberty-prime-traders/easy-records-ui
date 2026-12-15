import {computed, inject, Injectable, Signal, signal} from '@angular/core'
import {tap} from 'rxjs/operators'
import {UserPermission} from '../../../api/cross-tier/core/authorization/user-permission.enum'
import {AuthenticationService} from '../../../api/platform-level/authentication/authentication.service'
import {
  OrganizationAdminService
} from '../../../api/platform-level/organization/organization-admin/organization-admin.service'
import {LibertyAccessService} from '../../../api/organization-level/core/liberty-access/liberty-access.service'
import {UserRole} from '../../../api/cross-tier/core/authorization/user-role.enum'
import {LibertyGoogleAuthService} from './liberty-google-auth.service'

@Injectable({ providedIn: 'root' })
export class UserContextService {
  private readonly authenticationService = inject(AuthenticationService)
  private readonly organizationAdminService = inject(OrganizationAdminService)
  private readonly googleAuthService = inject(LibertyGoogleAuthService)
  private readonly libertyAccessService = inject(LibertyAccessService)

  private readonly _isOrganizationAdmin = signal<boolean>(false)

  private readonly loggedInUser = this.authenticationService.loggedInUser
  private readonly loginResponse = this.authenticationService.loginResponse
  readonly isOrganizationAdmin = this._isOrganizationAdmin.asReadonly()
  readonly userFullName = computed(() => this.loggedInUser()?.fullName ?? '')
  readonly emailAddress = computed(() => this.loggedInUser()?.email ?? '')
  readonly token = computed(() => this.loginResponse()?.sessionToken ?? '')
  readonly isPlatformAdmin = this.hasRole(UserRole.PLATFORM_ADMIN)
  readonly canCreateOrganization = this.hasPermission(UserPermission.CREATE_ORGANIZATION)
  readonly isLibertyAdmin = computed(() =>
    this.libertyAccessService.isLibertyAdmin() || this.isPlatformAdmin()
  )
  readonly initials = computed(() =>  this.loggedInUser()?.initials ?? '')

  private hasRole(role: UserRole): Signal<boolean> {
    return computed(() => this.loginResponse()?.verifiedRoles.includes(role) ?? false)
  }

  private hasPermission(permission: UserPermission): Signal<boolean> {
    return computed(() => this.loginResponse()?.verifiedPermissions.includes(permission) ?? false)
  }

  checkOrganizationAdminStatus(): void {
    this.organizationAdminService.isOrganizationAdmin$().pipe(
      tap(isAdmin => this._isOrganizationAdmin.set(isAdmin))
    ).subscribe()
  }

  // Reloads so no store, signal or in-flight request carries the signed-out session into the next sign-in.
  signOut(redirectPath: string): void {
    this.googleAuthService.clearStoredCredential()
    window.location.assign(redirectPath)
  }
}
