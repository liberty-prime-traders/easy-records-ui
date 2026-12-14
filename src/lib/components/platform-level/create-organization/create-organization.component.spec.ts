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
    post: jest.Mock
    resetProcessingStatus: jest.Mock
    selectProcessingStatus: ReturnType<typeof signal<ProcessingStatus>>
    selectLoading: ReturnType<typeof signal<boolean>>
    selectFailureMessages: ReturnType<typeof signal<string[] | undefined>>
    selectFirst: jest.Mock
  }
  let reservedSubdomainService: {
    verifySubdomainAvailability: jest.Mock
    resetProcessingStatus: jest.Mock
    selectProcessingStatus: ReturnType<typeof signal<ProcessingStatus>>
    selectLoading: ReturnType<typeof signal<boolean>>
    selectFailureMessages: ReturnType<typeof signal<string[] | undefined>>
    selectFirst: jest.Mock
  }

  beforeEach(() => {
    organizationService = {
      post: jest.fn(),
      resetProcessingStatus: jest.fn(),
      selectProcessingStatus: signal(ProcessingStatus.IDLE),
      selectLoading: signal(false),
      selectFailureMessages: signal<string[] | undefined>(undefined),
      selectFirst: jest.fn()
    }
    reservedSubdomainService = {
      verifySubdomainAvailability: jest.fn(),
      resetProcessingStatus: jest.fn(),
      selectProcessingStatus: signal(ProcessingStatus.IDLE),
      selectLoading: signal(false),
      selectFailureMessages: signal<string[] | undefined>(undefined),
      selectFirst: jest.fn()
    }

    TestBed.configureTestingModule({
      providers: [
        {provide: OrganizationService, useValue: organizationService},
        {provide: ReservedSubdomainService, useValue: reservedSubdomainService},
        {provide: SessionContextService, useValue: {selectOrganization: jest.fn()}},
        {provide: Router, useValue: {navigate: jest.fn().mockResolvedValue(true)}},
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

    expect(organizationService.post).toHaveBeenCalledTimes(1)
    expect(organizationService.post).toHaveBeenCalledWith({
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

    expect(reservedSubdomainService.verifySubdomainAvailability).toHaveBeenCalledTimes(1)
    expect(reservedSubdomainService.verifySubdomainAvailability).toHaveBeenCalledWith('northfield')
    expect(organizationService.resetProcessingStatus).toHaveBeenCalledTimes(1)
    expect(organizationService.resetProcessingStatus).toHaveBeenCalledWith()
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
