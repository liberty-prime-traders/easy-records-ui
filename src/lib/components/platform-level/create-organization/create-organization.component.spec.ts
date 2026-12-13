import {signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, Router} from '@angular/router'
import {OrganizationService} from '../../../api/platform-level/organization/organization.service'
import {SignupTemplate} from '../../../api/platform-level/organization/signup-template.enum'
import {ReservedSubdomainService} from '../../../api/platform-level/reserved-subdomain/reserved-subdomain.service'
import {ProcessingStatus} from '../../../utils/types/processing-status.enum'
import {SessionContextService} from '../../../utils/services/session-context.service'
import {CreateOrganizationComponent} from './create-organization.component'

describe('CreateOrganizationComponent', () => {
  let component: CreateOrganizationComponent
  let organizationService: {
    post: jasmine.Spy
    resetProcessingStatus: jasmine.Spy
    selectProcessingStatus: ReturnType<typeof signal<ProcessingStatus>>
    selectLoading: ReturnType<typeof signal<boolean>>
    selectFailureMessages: ReturnType<typeof signal<string[] | undefined>>
    selectFirst: jasmine.Spy
  }
  let reservedSubdomainService: {
    verifySubdomainAvailability: jasmine.Spy
    resetProcessingStatus: jasmine.Spy
    selectProcessingStatus: ReturnType<typeof signal<ProcessingStatus>>
    selectLoading: ReturnType<typeof signal<boolean>>
    selectFailureMessages: ReturnType<typeof signal<string[] | undefined>>
    selectFirst: jasmine.Spy
  }

  beforeEach(() => {
    organizationService = {
      post: jasmine.createSpy('post'),
      resetProcessingStatus: jasmine.createSpy('resetProcessingStatus'),
      selectProcessingStatus: signal(ProcessingStatus.IDLE),
      selectLoading: signal(false),
      selectFailureMessages: signal<string[] | undefined>(undefined),
      selectFirst: jasmine.createSpy('selectFirst')
    }
    reservedSubdomainService = {
      verifySubdomainAvailability: jasmine.createSpy('verifySubdomainAvailability'),
      resetProcessingStatus: jasmine.createSpy('resetProcessingStatus'),
      selectProcessingStatus: signal(ProcessingStatus.IDLE),
      selectLoading: signal(false),
      selectFailureMessages: signal<string[] | undefined>(undefined),
      selectFirst: jasmine.createSpy('selectFirst')
    }

    TestBed.configureTestingModule({
      providers: [
        {provide: OrganizationService, useValue: organizationService},
        {provide: ReservedSubdomainService, useValue: reservedSubdomainService},
        {provide: SessionContextService, useValue: {selectOrganization: jasmine.createSpy('selectOrganization')}},
        {provide: Router, useValue: {navigate: jasmine.createSpy('navigate').and.resolveTo(true)}},
        {provide: ActivatedRoute, useValue: {}}
      ]
    })

    component = TestBed.runInInjectionContext(() => new CreateOrganizationComponent())
  })

  it('includes the selected setup template when creating an organization', () => {
    component.formValue.set({
      name: 'Northfield Power Cooperative',
      description: 'Retail shop',
      subdomain: 'northfield',
      passCode: '00000000-0000-0000-0000-000000000000',
      signupTemplate: SignupTemplate.RETAIL_SHOP
    })

    component.createOrganization()

    expect(organizationService.post).toHaveBeenCalledOnceWith({
      name: 'Northfield Power Cooperative',
      description: 'Retail shop',
      subdomain: 'northfield',
      passCode: '00000000-0000-0000-0000-000000000000',
      signupTemplate: SignupTemplate.RETAIL_SHOP
    })
  })

  it('verifies the entered domain and resets organization processing', () => {
    component.formValue.update(value => ({...value, subdomain: 'northfield'}))

    component.verifyDomain()

    expect(reservedSubdomainService.verifySubdomainAvailability).toHaveBeenCalledOnceWith('northfield')
    expect(organizationService.resetProcessingStatus).toHaveBeenCalledOnceWith()
    expect(component.requestedSubdomain()).toBe('northfield')
  })

  it('resets the form and clears the selected setup template', () => {
    component.formValue.set({
      name: 'Northfield Power Cooperative',
      description: 'Retail shop',
      subdomain: 'northfield',
      passCode: '00000000-0000-0000-0000-000000000000',
      signupTemplate: SignupTemplate.RETAIL_SHOP
    })

    component.resetForm()

    expect(component.formValue()).toEqual({
      name: '',
      description: '',
      subdomain: '',
      passCode: '',
      signupTemplate: null
    })
  })
})
