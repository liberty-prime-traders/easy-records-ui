import {of} from 'rxjs'
import {ComponentFixture, TestBed} from '@angular/core/testing'
import {LocationProduct} from '../../../../../api/location-level/retail/location-product/location-product.model'
import {StockCount, StockCountLine} from '../../../../../api/location-level/retail/stock-count/stock-count.model'
import {StockCountStatus} from '../../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {UnitConversionGraphService} from '../../../../../api/organization-level/retail/unit-conversion/unit-conversion-graph.service'
import {UnitPluralDerivation} from '../../../../../api/organization-level/retail/unit-conversion/unit-plural-derivation.enum'
import {ScreenSizeService} from '../../../../../utils/services/screen-size.service'
import {StockCountLineGridComponent} from './stock-count-line-grid.component'

describe('StockCountLineGridComponent', () => {
  let fixture: ComponentFixture<StockCountLineGridComponent>
  let component: StockCountLineGridComponent

  const unitConversionGraphService = {
    getUnitLabel: jest.fn((unitId: string, derivation: UnitPluralDerivation) => `${unitId}-${derivation}`),
    getTargets: jest.fn(() => new Map([
      ['case', {id: 'case', name: 'Case', code: 'cs', factor: 12}]
    ]))
  }

  const line = (overrides: Partial<StockCountLine> = {}): StockCountLine => ({
    id: 'line-1',
    locationProductId: 'product-1',
    expectedStorageQuantity: 4,
    userProvidedQuantity: null,
    unitId: 'each',
    storageUnitsPerUserProvidedUnit: 1,
    storageCountedQuantity: null,
    reasons: [],
    decision: null,
    ...overrides
  })

  const count = (overrides: Partial<StockCount> = {}): StockCount => ({
    id: 'count-1',
    status: StockCountStatus.OPEN,
    countDate: '2026-12-15',
    blind: false,
    countType: null,
    startedOn: null,
    reviewedOn: null,
    closedOn: null,
    lineCount: 1,
    countedLineCount: 0,
    uncountedZeroStockLineCount: 0,
    uncountedHasStockLineCount: 1,
    varianceStorageQuantity: null,
    lines: [line()],
    ...overrides
  } as StockCount)

  const product = (overrides: Partial<LocationProduct> = {}): LocationProduct => ({
    id: 'product-1',
    productGroupName: 'Beverages',
    productName: 'Cola 500ml',
    referenceNumber: 'SKU-100',
    baseUnitId: 'each',
    ...overrides
  } as LocationProduct)

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? ''
  const headers = () =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('th')).map(th => th.textContent?.trim())

  const configure = (isMobile: boolean) => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        {provide: ScreenSizeService, useValue: {isTabletOrSmaller$: of(isMobile)}},
        {provide: UnitConversionGraphService, useValue: unitConversionGraphService}
      ]
    })
    unitConversionGraphService.getUnitLabel.mockClear()
    unitConversionGraphService.getTargets.mockClear()
    fixture = TestBed.createComponent(StockCountLineGridComponent)
    component = fixture.componentInstance
  }

  it('offers the base unit and converted alternatives', () => {
    configure(false)

    expect(component.unitOptions('each')).toEqual([
      {label: 'each-SINGULAR', value: 'each'},
      {label: 'case-PLURAL', value: 'case'}
    ])
  })

  it('only enables quantity editing once a valid unit conversion is selected', () => {
    configure(false)

    expect(component.canEditLine(line({unitId: null, storageUnitsPerUserProvidedUnit: null}))).toBe(false)
    expect(component.canEditLine(line({unitId: 'each', storageUnitsPerUserProvidedUnit: 1}))).toBe(true)
    expect(component.canEditLine(line({unitId: 'each', storageUnitsPerUserProvidedUnit: 0}))).toBe(false)
  })

  it('renders the product, expected quantity, unit picker and count input per line', () => {
    configure(false)
    fixture.componentRef.setInput('count', count())
    fixture.componentRef.setInput('productMap', new Map([['product-1', product()]]))
    fixture.detectChanges()

    expect(headers()).toEqual(['Product', 'Expected', 'Counted', 'Variance'])
    expect(text()).toContain('Cola 500ml')
    expect(text()).toContain('SKU-100')
    const cells = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr td')).map(td => td.textContent?.trim())
    expect(cells[1]).toBe('4 each-FROM_VALUE')
    expect(text()).toContain('Each')
    expect((fixture.nativeElement as HTMLElement).querySelector('p-select')).not.toBeNull()
    expect((fixture.nativeElement as HTMLElement).querySelector('.p-inputnumber-input')).not.toBeNull()
  })

  it('hides the expected quantity on blind counts', () => {
    configure(false)
    fixture.componentRef.setInput('count', count({blind: true}))
    fixture.componentRef.setInput('productMap', new Map([['product-1', product()]]))
    fixture.detectChanges()

    expect(text()).not.toContain('Expected')
    expect(text()).toContain('Counted')
  })

  it('keeps expected quantities hidden on mobile cards for blind counts', () => {
    configure(true)
    fixture.componentRef.setInput('count', count({blind: true}))
    fixture.componentRef.setInput('productMap', new Map([['product-1', product()]]))
    fixture.detectChanges()

    expect(text()).not.toContain('Expected')
    expect(text()).not.toContain('Hidden')
  })

  it('disables the count input on lines without a valid unit conversion', () => {
    configure(false)
    fixture.componentRef.setInput('count', count({lines: [line({unitId: null, storageUnitsPerUserProvidedUnit: null})]}))
    fixture.componentRef.setInput('productMap', new Map([['product-1', product()]]))
    fixture.detectChanges()

    const input = (fixture.nativeElement as HTMLElement).querySelector('.p-inputnumber-input') as HTMLInputElement
    expect(input).not.toBeNull()
    expect(input.disabled).toBe(true)
  })

  it('renders stacked mobile cards with the expected row per line', () => {
    configure(true)
    fixture.componentRef.setInput('count', count({blind: false}))
    fixture.componentRef.setInput('productMap', new Map([['product-1', product()]]))
    fixture.detectChanges()

    expect((fixture.nativeElement as HTMLElement).querySelector('p-table')).toBeNull()
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('article')).toHaveLength(1)
    expect(text()).toContain('Cola 500ml SKU-100 · Beverages')
    expect(text()).toContain('Expected')
    expect(text()).not.toContain('Hidden')
  })

  it('shows an empty message when the count has no lines', () => {
    configure(false)
    fixture.componentRef.setInput('count', count({lines: []}))
    fixture.componentRef.setInput('productMap', new Map())
    fixture.detectChanges()

    expect(text()).toContain('No count lines found.')
  })
})
