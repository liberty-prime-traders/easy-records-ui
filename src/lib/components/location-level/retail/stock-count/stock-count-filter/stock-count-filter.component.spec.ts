import {ComponentFixture, TestBed} from '@angular/core/testing'
import {StockCountStatus} from '../../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {StockCountFilterComponent} from './stock-count-filter.component'

describe('StockCountFilterComponent', () => {
  let fixture: ComponentFixture<StockCountFilterComponent>
  let component: StockCountFilterComponent

  beforeEach(() => {
    TestBed.configureTestingModule({})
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

  it('renders a search input and a status select', () => {
    const element = fixture.nativeElement as HTMLElement

    expect(element.querySelector('input[aria-label="Search counts"]')).not.toBeNull()
    expect(element.querySelector('[aria-label="Filter by status"]')).not.toBeNull()
    expect(element.querySelectorAll('p-select')).toHaveLength(1)
  })

  it('emits the typed search text', () => {
    const emitted = jest.fn()
    component.searchChange.subscribe(emitted)
    const input = (fixture.nativeElement as HTMLElement).querySelector('input[aria-label="Search counts"]') as HTMLInputElement

    input.value = 'SC-000'
    input.dispatchEvent(new Event('input'))

    expect(emitted).toHaveBeenCalledWith('SC-000')
  })
})
