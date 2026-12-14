import {signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {of, throwError} from 'rxjs'
import {Router} from '@angular/router'
import {Organization} from '../../../../api/platform-level/organization/organization.model'
import {OrganizationService} from '../../../../api/platform-level/organization/organization.service'
import {SessionContextService} from '../../../../utils/services/session-context.service'
import {OrganizationLaunchService} from './organization-launch.service'
import {OrganizationNavContentComponent} from './organization-nav-content.component'

describe('OrganizationNavContentComponent', () => {
  const selectedOrganization = {
    id: 'org-1',
    name: 'Northfield Power Cooperative',
    subdomain: 'northfield'
  } as Organization

  let organizationLaunchService: {
    launchOrganization: jest.Mock
    launchingInProgress: ReturnType<typeof signal<boolean>>
    errorMessages: ReturnType<typeof signal<string[] | undefined>>
  }
  let fetchMemberships$: jest.Mock

  beforeEach(() => {
    organizationLaunchService = {
      launchOrganization: jest.fn(),
      launchingInProgress: signal(false),
      errorMessages: signal<string[] | undefined>(undefined)
    }
    fetchMemberships$ = jest.fn().mockReturnValue(of([selectedOrganization]))

    TestBed.configureTestingModule({
      providers: [
        {
          provide: SessionContextService,
          useValue: {
            knownOrganizations: signal([selectedOrganization]),
            selectedOrganization: signal(selectedOrganization),
            setPublicOrganizations: jest.fn()
          }
        },
        {provide: OrganizationLaunchService, useValue: organizationLaunchService},
        {provide: OrganizationService, useValue: {fetchMemberships$}},
        {provide: Router, useValue: {navigate: jest.fn()}}
      ]
    })
  })

  const createComponent = () => TestBed.runInInjectionContext(() => new OrganizationNavContentComponent())

  it('closes the picker when the current organization is selected again', () => {
    const component = createComponent()
    const closePicker = jest.spyOn(component.closePopOver, 'emit')

    component.launchOrganization('northfield')

    expect(closePicker).toHaveBeenCalledTimes(1)
    expect(closePicker).toHaveBeenCalledWith()
    expect(organizationLaunchService.launchOrganization).not.toHaveBeenCalled()
  })

  it('loads and publishes the user organization memberships on initialization', () => {
    const component = createComponent()
    const sessionContext = TestBed.inject(SessionContextService) as unknown as {
      setPublicOrganizations: jest.Mock
    }

    component.ngOnInit()

    expect(sessionContext.setPublicOrganizations).toHaveBeenCalledTimes(1)
    expect(sessionContext.setPublicOrganizations).toHaveBeenCalledWith([selectedOrganization])
    expect(component.errorMessages()).toEqual([])
  })

  it('surfaces a membership load failure without clearing known organizations', () => {
    fetchMemberships$.mockReturnValue(throwError(() => ({error: 'Unable to load memberships'})))
    const component = createComponent()
    const sessionContext = TestBed.inject(SessionContextService) as unknown as {
      setPublicOrganizations: jest.Mock
    }

    component.ngOnInit()

    expect(sessionContext.setPublicOrganizations).not.toHaveBeenCalled()
    expect(component.errorMessages()).toEqual(['Unable to load memberships'])
  })

  it('clears a previous membership error when a later fetch succeeds', () => {
    fetchMemberships$
      .mockReturnValueOnce(throwError(() => ({error: 'Unable to load memberships'})))
      .mockReturnValueOnce(of([selectedOrganization]))
    const component = createComponent()
    const sessionContext = TestBed.inject(SessionContextService) as unknown as {
      setPublicOrganizations: jest.Mock
    }

    component.ngOnInit()
    expect(component.errorMessages()).toEqual(['Unable to load memberships'])

    component.ngOnInit()
    expect(component.errorMessages()).toEqual([])
    expect(sessionContext.setPublicOrganizations).toHaveBeenCalledWith([selectedOrganization])
  })

  it('delegates a different organization to the launch service', () => {
    const component = createComponent()

    component.launchOrganization('other-org')

    expect(organizationLaunchService.launchOrganization).toHaveBeenCalledTimes(1)
    expect(organizationLaunchService.launchOrganization).toHaveBeenCalledWith('other-org', expect.any(Function))
  })
})
