import {of} from 'rxjs'
import {ComponentFixture, TestBed} from '@angular/core/testing'
import {StockCountStatus} from '../../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {StockCountType} from '../../../../../api/location-level/retail/stock-count/stock-count-type.enum'
import {StockCount} from '../../../../../api/location-level/retail/stock-count/stock-count.model'
import {ScreenSizeService} from '../../../../../utils/services/screen-size.service'
import {StockCountGridComponent} from './stock-count-grid.component'

describe('StockCountGridComponent', () => {
  let fixture: ComponentFixture<StockCountGridComponent>
  let component: StockCountGridComponent

  const count = (overrides: Partial<StockCount> = {}): StockCount => ({
    id: 'count-1',
    referenceNumber: 'SC-0001',
    status: StockCountStatus.OPEN,
    countDate: '2026-12-15',
    blind: true,
    countType: StockCountType.FULL,
    startedOn: null,
    startedBy: null,
    reviewedOn: null,
    closedOn: null,
    lineCount: 3,
    countedLineCount: 1,
    uncountedZeroStockLineCount: 0,
    uncountedHasStockLineCount: 1,
    varianceStorageQuantity: null,
    varianceLineCount: null,
    lines: [
      {id: 'line-1', locationProductId: 'product-1', expectedStorageQuantity: 3, userProvidedQuantity: 3, unitId: 'unit-1', storageUnitsPerUserProvidedUnit: 1, storageCountedQuantity: 3},
      {id: 'line-2', locationProductId: 'product-2', expectedStorageQuantity: 2, userProvidedQuantity: null, unitId: null, storageUnitsPerUserProvidedUnit: null, storageCountedQuantity: null},
      {id: 'line-3', locationProductId: 'product-3', expectedStorageQuantity: 1, userProvidedQuantity: 1, unitId: 'unit-1', storageUnitsPerUserProvidedUnit: 1, storageCountedQuantity: 0}
    ],
    ...overrides
  } as StockCount)

  const rows = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr'))
  const cards = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button.surface-card'))
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? ''

  const configure = (isMobile: boolean) => {
    TestBed.configureTestingModule({
      providers: [
        {provide: ScreenSizeService, useValue: {isTabletOrSmaller$: of(isMobile)}}
      ]
    })
    fixture = TestBed.createComponent(StockCountGridComponent)
    component = fixture.componentInstance
  }

  beforeEach(() => {
    TestBed.resetTestingModule()
  })

  it('renders mockup columns and parity values in desktop rows', () => {
    configure(false)
    fixture.componentRef.setInput('counts', [count({
      countType: null,
      startedOn: '2026-12-15T10:00:00Z',
      startedBy: 'Amina User',
      varianceLineCount: 1
    })])
    fixture.detectChanges()

    const headers = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('th')).map(th => th.textContent?.trim())
    expect(headers.slice(0, 7)).toEqual(['Reference', 'Type', 'Started', 'Started By', 'Counted', 'Variances', 'Status'])
    expect(rows()).toHaveLength(1)
    expect(text()).toContain('SC-0001')
    expect(text()).toContain('Set at close')
    expect(text()).toContain('Amina User')
    expect(text()).toContain('1 of 3')
    expect(text()).toContain('Variances')
  })

  it('emits the selected count when a row action is clicked', () => {
    configure(false)
    const selected = jest.fn()
    fixture.componentRef.setInput('counts', [count()])
    const subscription = fixture.componentInstance.countSelected.subscribe(selected)
    fixture.detectChanges()

    ;(rows()[0].querySelector('button') as HTMLButtonElement).click()

    expect(selected).toHaveBeenCalledWith(expect.objectContaining({id: 'count-1'}))
    subscription.unsubscribe()
  })

  it('renders zero variances as a dash in the list', () => {
    configure(false)
    fixture.componentRef.setInput('counts', [count({varianceLineCount: 0})])
    fixture.detectChanges()

    expect(rows()[0].querySelectorAll('td')[5].textContent?.trim()).toBe('—')
  })

  it('renders mobile cards instead of the table on narrow screens', () => {
    configure(true)
    fixture.componentRef.setInput('counts', [count()])
    fixture.detectChanges()

    expect((fixture.nativeElement as HTMLElement).querySelector('p-table')).toBeNull()
    expect(cards()).toHaveLength(1)
    expect(text()).toContain('SC-0001')
    expect(text()).toContain('Not started')
    expect(text()).toContain('1 of 3 counted')
    expect(text()).not.toContain('Variances')
    expect((fixture.nativeElement as HTMLElement).querySelector('p-progressbar')).not.toBeNull()
  })

  it('renders the mockup card summary with person line and inline variances', () => {
    configure(true)
    fixture.componentRef.setInput('counts', [count({
      startedOn: '2026-12-15T10:00:00Z',
      startedBy: 'Amina User',
      varianceLineCount: 1
    })])
    fixture.detectChanges()

    expect(text()).not.toContain('Not started')
    expect(text()).toMatch(/Dec \d+ · Amina User/)
    expect(text()).toContain('1 of 3 counted · 1 variance')
    expect(text()).not.toContain('Started By')
    const countedSummary = (cards()[0].querySelectorAll('span')[3] as HTMLElement)
    expect(countedSummary.classList).toContain('text-color')
    expect(countedSummary.classList).not.toContain('text-color-secondary')
  })

  it('uses the secondary text color for draft counted summaries and shows the desktop review note', () => {
    configure(true)
    fixture.componentRef.setInput('counts', [
      count({status: StockCountStatus.DRAFT}),
      count({id: 'count-2', status: StockCountStatus.REVIEW, startedOn: '2026-12-15T10:00:00Z', startedBy: 'Amina User'})
    ])
    fixture.detectChanges()

    const cardElements = cards()
    const draftSummary = cardElements[0].querySelectorAll('span')[2] as HTMLElement
    expect(draftSummary.classList).toContain('text-color-secondary')
    expect(draftSummary.classList).not.toContain('text-color')
    expect(cardElements[1].textContent).toContain('Review is done on the desktop.')
  })

  it('omits the progress bar for counts that are not open', () => {
    configure(true)
    fixture.componentRef.setInput('counts', [count({status: StockCountStatus.CLOSED})])
    fixture.detectChanges()

    expect((fixture.nativeElement as HTMLElement).querySelector('p-progressbar')).toBeNull()
  })

  it('shows an empty message when there are no counts', () => {
    configure(false)
    fixture.componentRef.setInput('counts', [])
    fixture.detectChanges()

    expect(text()).toContain('No stock counts yet. Create a count to begin.')
  })
})
