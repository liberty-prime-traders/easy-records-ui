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
    reviewedOn: null,
    closedOn: null,
    lineCount: 3,
    countedLineCount: 1,
    varianceStorageQuantity: null,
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
        {provide: ScreenSizeService, useValue: {isMobileNavigation$: of(isMobile)}}
      ]
    })
    fixture = TestBed.createComponent(StockCountGridComponent)
    component = fixture.componentInstance
  }

  beforeEach(() => {
    TestBed.resetTestingModule()
  })

  it('counts only lines with a persisted storage quantity', () => {
    configure(false)
    expect(component.countedProducts(count())).toBe(2)
  })

  it('renders a desktop table row per count with reference, status and progress', () => {
    configure(false)
    fixture.componentRef.setInput('counts', [count(), count({id: 'count-2', referenceNumber: 'SC-0002', status: StockCountStatus.CLOSED, blind: false})])
    fixture.detectChanges()

    const headers = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('th')).map(th => th.textContent?.trim())
    expect(headers.slice(0, 5)).toEqual(['Reference', 'Count date', 'Status', 'Progress', 'Mode'])
    expect(rows()).toHaveLength(2)
    expect(text()).toContain('SC-0001')
    expect(text()).toContain('2 of 3')
    expect(text()).toContain('Blind count')
    expect(text()).toContain('Expected quantities visible')
    expect(text()).toContain('CLOSED')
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

  it('renders mobile cards instead of the table on narrow screens', () => {
    configure(true)
    fixture.componentRef.setInput('counts', [count()])
    fixture.detectChanges()

    expect((fixture.nativeElement as HTMLElement).querySelector('p-table')).toBeNull()
    expect(cards()).toHaveLength(1)
    expect(text()).toContain('SC-0001')
    expect(text()).toContain('2 of 3 counted')
  })

  it('shows an empty message when there are no counts', () => {
    configure(false)
    fixture.componentRef.setInput('counts', [])
    fixture.detectChanges()

    expect(text()).toContain('No stock counts yet. Create a count to begin.')
  })
})
