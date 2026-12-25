import {signal} from '@angular/core'
import {ComponentFixture, TestBed} from '@angular/core/testing'
import {PurchaseActivityEntry, PurchaseActivityAction, PurchaseActivityOutcome} from '../../../../../../api/location-level/retail/purchase_activity/purchase-activity.model'
import {PurchaseActivityService} from '../../../../../../api/location-level/retail/purchase_activity/purchase-activity.service'
import {PurchaseActivityLogComponent} from './purchase-activity-log.component'

describe('PurchaseActivityLogComponent', () => {
  let fixture: ComponentFixture<PurchaseActivityLogComponent>
  let entries: ReturnType<typeof signal<PurchaseActivityEntry[]>>
  let loadFailed: ReturnType<typeof signal<boolean>>
  let retry: jest.Mock

  const entry = (id: string): PurchaseActivityEntry => ({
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

  const logText = () => (fixture.nativeElement as HTMLElement).querySelector('#purchase-activity-log')?.textContent ?? ''

  beforeEach(() => {
    entries = signal([entry('entry-1')])
    loadFailed = signal(true)
    retry = jest.fn()
    TestBed.configureTestingModule({
      providers: [{
        provide: PurchaseActivityService,
        useValue: {
          selectAll: entries,
          selectLoading: signal(false),
          loadFailed,
          retry
        }
      }]
    })
    fixture = TestBed.createComponent(PurchaseActivityLogComponent)
    fixture.detectChanges()
  })

  it('shows the load failure and retry action instead of stale entries', () => {
    expect(logText()).toContain('Could not load the activity.')
    expect(logText()).not.toContain('Purchase Started')

    const retryButton = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'))
      .find(button => button.textContent?.includes('Try Again'))
    retryButton?.click()

    expect(retry).toHaveBeenCalledTimes(1)
  })
})
