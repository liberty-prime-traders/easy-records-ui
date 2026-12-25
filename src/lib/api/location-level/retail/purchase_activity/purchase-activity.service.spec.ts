import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {PurchaseActivityEntry, PurchaseActivityAction, PurchaseActivityOutcome} from './purchase-activity.model'
import {PurchaseActivityService} from './purchase-activity.service'

describe('PurchaseActivityService', () => {
  let service: PurchaseActivityService
  let http: HttpTestingController

  const url = '/secured/purchase-sessions/session-1/activity'

  const activityEntry = (id: string): PurchaseActivityEntry => ({
    id,
    action: PurchaseActivityAction.PURCHASE_STARTED,
    outcome: PurchaseActivityOutcome.SUCCEEDED,
    failureCode: null,
    failureMessage: null,
    details: null,
    createdOn: '2026-12-25T10:00:00+03:00',
    createdById: 'user-1',
    createdByName: 'Buyer One'
  }) as PurchaseActivityEntry

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]})
    service = TestBed.inject(PurchaseActivityService)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('loads activity once per session', () => {
    service.loadActivityOnce('session-1')
    http.expectOne(url).flush([activityEntry('entry-1')])

    expect(service.selectAll().map(entry => entry.id)).toEqual(['entry-1'])
    expect(service.isLoaded()).toBe(true)
    expect(service.loadFailed()).toBe(false)

    service.loadActivityOnce('session-1')
    http.expectNone(url)
  })

  it('reports a failure until the user retries', () => {
    service.loadActivityOnce('session-1')
    http.expectOne(url).flush({message: 'failure'}, {status: 500, statusText: 'Server Error'})

    expect(service.isLoaded()).toBe(false)
    expect(service.loadFailed()).toBe(true)

    service.loadActivityOnce('session-1')
    http.expectNone(url)

    service.retry()
    http.expectOne(url).flush([activityEntry('entry-2')])

    expect(service.selectAll().map(entry => entry.id)).toEqual(['entry-2'])
    expect(service.isLoaded()).toBe(true)
    expect(service.loadFailed()).toBe(false)
  })

  it('replaces an in-flight refresh instead of clearing a mutation refresh', () => {
    service.loadActivityOnce('session-1')
    http.expectOne(url).flush([activityEntry('entry-1')])

    service.refreshIfLoaded('session-1')
    const staleRefresh = http.expectOne(url)
    service.refreshIfLoaded('session-1')

    expect(staleRefresh.cancelled).toBe(true)
    http.expectOne(url).flush([activityEntry('entry-2')])

    expect(service.selectAll().map(entry => entry.id)).toEqual(['entry-2'])
    expect(service.isLoaded()).toBe(true)
    expect(service.loadFailed()).toBe(false)
  })

  it('clears a loaded session when another session becomes active', () => {
    service.loadActivityOnce('session-1')
    http.expectOne(url).flush([activityEntry('entry-1')])

    service.refreshIfLoaded('session-2')

    expect(service.selectAll()).toEqual([])
    expect(service.isLoaded()).toBe(false)
    expect(service.loadFailed()).toBe(false)
    http.expectNone('/secured/purchase-sessions/session-2/activity')
  })

  it('keeps a failed refresh visible even when an earlier load had entries', () => {
    service.loadActivityOnce('session-1')
    http.expectOne(url).flush([activityEntry('entry-1')])

    service.refreshIfLoaded('session-1')
    http.expectOne(url).flush({message: 'failure'}, {status: 500, statusText: 'Server Error'})

    expect(service.loadFailed()).toBe(true)
    expect(service.isLoaded()).toBe(false)
  })
})
