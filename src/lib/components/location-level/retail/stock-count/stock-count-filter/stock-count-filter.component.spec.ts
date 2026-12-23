import {ComponentFixture, TestBed} from '@angular/core/testing'
import {BehaviorSubject, of} from 'rxjs'
import {StockCountStatus} from '../../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {ScreenSizeService} from '../../../../../utils/services/screen-size.service'
import {StockCountFilterComponent} from './stock-count-filter.component'

describe('StockCountFilterComponent', () => {
  let fixture: ComponentFixture<StockCountFilterComponent>
  let component: StockCountFilterComponent
  const isTabletOrSmaller$ = new BehaviorSubject(false)

  beforeEach(() => {
    isTabletOrSmaller$.next(false)
    TestBed.configureTestingModule({
      providers: [{provide: ScreenSizeService, useValue: {
        isMobileNavigation$: of(false),
        isTabletOrSmaller$
      }}]
    })
    fixture = TestBed.createComponent(StockCountFilterComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('offers all lifecycle statuses with an all option', () => {
    expect(component.statusOptions).toEqual(expect.arrayContaining([
      {label: 'All', value: 'ALL'},
      expect.objectContaining({value: StockCountStatus.DRAFT}),
      expect.objectContaining({value: StockCountStatus.OPEN}),
      expect.objectContaining({value: StockCountStatus.REVIEW}),
      expect.objectContaining({value: StockCountStatus.CLOSED})
    ]))
  })

  it('renders the date range and desktop status checkboxes without a search input', () => {
    const element = fixture.nativeElement as HTMLElement

    expect(element.querySelector('input[aria-label="Search counts"]')).toBeNull()
    expect(element.querySelector('#stock-count-from-date')).not.toBeNull()
    expect(element.querySelector('#stock-count-to-date')).not.toBeNull()
    expect(element.querySelectorAll('p-checkbox').length).toBe(Object.values(StockCountStatus).length)
  })

  it('renders the search input on tablet and smaller', () => {
    isTabletOrSmaller$.next(true)
    fixture.detectChanges()
    const element = fixture.nativeElement as HTMLElement

    const input = element.querySelector('input[aria-label="Search counts"]')
    expect(input).not.toBeNull()
    expect(input?.classList.contains('p-inputtext')).toBe(true)
  })

  it('emits the typed search text', () => {
    isTabletOrSmaller$.next(true)
    fixture.detectChanges()
    const emitted = jest.fn()
    component.searchChange.subscribe(emitted)
    const input = (fixture.nativeElement as HTMLElement).querySelector('input[aria-label="Search counts"]') as HTMLInputElement

    input.value = 'SC-000'
    input.dispatchEvent(new Event('input'))

    expect(emitted).toHaveBeenCalledWith('SC-000')
  })

  it('formats selected dates as local ISO dates and clears them when removed', () => {
    const fromDate = jest.fn()
    component.fromDateChange.subscribe(fromDate)

    component.onFromDateChange(new Date(2026, 11, 1))
    component.onFromDateChange(null)

    expect(fromDate).toHaveBeenNthCalledWith(1, '2026-12-01')
    expect(fromDate).toHaveBeenNthCalledWith(2, null)
  })

  it('rejects a range where the start is after the end', () => {
    fixture.componentRef.setInput('fromDate', '2026-12-12')
    fixture.componentRef.setInput('toDate', '2026-12-10')
    fixture.detectChanges()

    expect(component.dateRangeInvalid()).toBe(true)
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Start date must be on or before the end date.')
  })

  it('supports multi-status selection on desktop and mobile status pills', () => {
    const emitted = jest.fn()
    component.statusesChange.subscribe(emitted)

    component.onDesktopStatusChange(StockCountStatus.DRAFT, false)
    component.onMobileStatusChange([StockCountStatus.REVIEW, StockCountStatus.OPEN])
    component.onMobileStatusChange(['ALL'])
    component.onMobileStatusChange(['ALL', StockCountStatus.DRAFT])
    fixture.componentRef.setInput('statuses', [StockCountStatus.DRAFT])
    component.onMobileStatusChange([StockCountStatus.DRAFT, 'ALL'])

    expect(emitted).toHaveBeenNthCalledWith(1, expect.not.arrayContaining([StockCountStatus.DRAFT]))
    expect(emitted).toHaveBeenNthCalledWith(2, [StockCountStatus.REVIEW, StockCountStatus.OPEN])
    expect(emitted).toHaveBeenNthCalledWith(3, [])
    expect(emitted).toHaveBeenNthCalledWith(4, [StockCountStatus.DRAFT])
    expect(emitted).toHaveBeenNthCalledWith(5, [])
  })

  it('selects the All pill when no status filter is active', () => {
    expect(component.mobileStatuses()).toEqual(['ALL'])
  })
})
