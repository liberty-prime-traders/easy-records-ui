import {Component, computed, inject, OnInit, output, signal} from '@angular/core'
import {Router} from '@angular/router'
import {Divider} from 'primeng/divider'
import {SessionContextService} from '../../../../utils/services/session-context.service'
import {OrganizationService} from '../../../../api/platform-level/organization/organization.service'
import {parseError} from '../../../../utils/errors'
import {ErrorSummaryComponent} from '../../../reusable/error-summary/error-summary.component'
import {LoadingContainerComponent} from '../../../reusable/loading-container/loading-container.component'
import {OrganizationLaunchService} from './organization-launch.service'

@Component({
  selector: 'esr-organization-nav-content',
  templateUrl: 'organization-nav-content.component.html',
  imports: [
    Divider,
    LoadingContainerComponent,
    ErrorSummaryComponent
  ]
})
export class OrganizationNavContentComponent implements OnInit {
  private readonly sessionContextService = inject(SessionContextService)
  private readonly router = inject(Router)
  private readonly organizationLaunchService = inject(OrganizationLaunchService)
  private readonly organizationService = inject(OrganizationService)

  readonly closePopOver = output()

  readonly knownOrganizations = this.sessionContextService.knownOrganizations
  readonly selectedOrgId = computed(() => this.sessionContextService.selectedOrganization()?.id)
  readonly launchingInProgress = this.organizationLaunchService.launchingInProgress

  private readonly _membershipErrorMessages = signal<string[] | undefined>(undefined)
  readonly membershipErrorMessages = this._membershipErrorMessages.asReadonly()
  readonly errorMessages = computed(() => [
    ...(this.organizationLaunchService.errorMessages() ?? []),
    ...(this.membershipErrorMessages() ?? []),
  ])

  ngOnInit() {
    this.organizationService.fetchMemberships$().subscribe({
      next: organizations => {
        this._membershipErrorMessages.set(undefined)
        this.sessionContextService.setPublicOrganizations(organizations)
      },
      error: error => this._membershipErrorMessages.set(parseError(error) ?? ['Failed to load organizations'])
    })
  }

  navigateToManualOrgSelection() {
    this.sessionContextService.clearSelectedOrganization()
    this.closePopOver.emit()
    this.router.navigate(['/secure']).then(() => window.location.reload())
  }

  launchOrganization(domain?: string) {
    const alreadySelected = domain === this.sessionContextService.selectedOrganization()?.subdomain
    if (alreadySelected) {
      this.closePopOver.emit()
      return
    }
    this.organizationLaunchService.launchOrganization(domain, () => {
      this.closePopOver.emit()
      window.location.reload()
    })
  }
}
