import {TestBed} from '@angular/core/testing'
import {defaultSaleSession} from '../../../../../api/location-level/retail/sale_session/sale-session-default.value'
import {ProductWithAvailability} from '../../../../../api/location-level/retail/product-lookup/product-with-availability.model'
import {SaleLine} from '../../../../../api/location-level/retail/sale_session/sale-session.model'
import {SaleSessionService} from '../../../../../api/location-level/retail/sale_session/sale-session.service'
import {SaleFormContext} from './sale-form-context'

describe('SaleFormContext auto print', () => {
  let context: SaleFormContext

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{provide: SaleSessionService, useValue: {}}]
    })
    context = TestBed.inject(SaleFormContext)
  })

  it('asks for a print once a sale is confirmed', () => {
    context.loadConfirmedSession(defaultSaleSession())

    expect(context.autoPrintAfterConfirm()).toBeTrue()
  })

  it('stops asking once the print has been started', () => {
    context.loadConfirmedSession(defaultSaleSession())

    context.markAutoPrinted()

    expect(context.autoPrintAfterConfirm()).toBeFalse()
  })

  it('does not ask for a print when an ordinary session is loaded', () => {
    context.loadConfirmedSession(defaultSaleSession())

    context.loadSession(defaultSaleSession())

    expect(context.autoPrintAfterConfirm()).toBeFalse()
  })
})

describe('SaleFormContext line removal', () => {
  let context: SaleFormContext
  let updateSaleLines: jasmine.Spy

  const milkIdentity = {transientId: 'milk-line'}
  const sugarIdentity = {transientId: 'sugar-line'}

  const saleLine = (identity: {transientId: string}, quantity: number): SaleLine => ({
    identity,
    unitId: 'pc',
    quantity,
    unitPriceOverride: 0
  } as unknown as SaleLine)

  beforeEach(() => {
    updateSaleLines = jasmine.createSpy('updateSaleLines')
    TestBed.configureTestingModule({
      providers: [{provide: SaleSessionService, useValue: {updateSaleLines}}]
    })
    context = TestBed.inject(SaleFormContext)
    context.loadSession({
      ...defaultSaleSession(),
      saleLines: [saleLine(milkIdentity, 3), saleLine(sugarIdentity, 2)]
    })
  })

  it('sends a removal through the line request', () => {
    context.sendLineRequest({removedIdentity: milkIdentity})

    expect(updateSaleLines).toHaveBeenCalledOnceWith(
      {additions: [], updates: [], removals: [milkIdentity]},
      jasmine.anything()
    )
  })

  it('sends the pending edit of another line with the removal so it is not lost', () => {
    context.updateLineQuantity(context.saleLines()[1], 5)

    context.sendLineRequest({removedIdentity: milkIdentity})

    expect(updateSaleLines).toHaveBeenCalledOnceWith(
      {
        additions: [],
        updates: [{identity: sugarIdentity, unitId: 'pc', quantity: 5, unitPriceOverride: null}],
        removals: [milkIdentity]
      },
      jasmine.anything()
    )
  })

  it('sends the pending edit of the removed line too, since the server skips it', () => {
    context.updateLineQuantity(context.saleLines()[0], 9)

    context.sendLineRequest({removedIdentity: milkIdentity})

    expect(updateSaleLines).toHaveBeenCalledOnceWith(
      {
        additions: [],
        updates: [{identity: milkIdentity, unitId: 'pc', quantity: 9, unitPriceOverride: null}],
        removals: [milkIdentity]
      },
      jasmine.anything()
    )
  })

  it('reloads the session the server answers with', () => {
    context.sendLineRequest({removedIdentity: milkIdentity})
    const answeredSession = {...defaultSaleSession(), saleLines: [saleLine(sugarIdentity, 2)]}

    updateSaleLines.calls.mostRecent().args[1].onSuccess(answeredSession)

    expect(context.saleLines().map(line => line.identity)).toEqual([sugarIdentity])
  })

  it('sends a new product as an addition with no removals', () => {
    context.sendLineRequest({newProduct: {id: 'tea-product'} as ProductWithAvailability})

    expect(updateSaleLines).toHaveBeenCalledOnceWith(
      {additions: [{locationProductId: 'tea-product', quantity: 1}], updates: [], removals: []},
      jasmine.anything()
    )
  })

  it('sends no removals with an ordinary line request', () => {
    context.sendLineRequest()

    expect(updateSaleLines).toHaveBeenCalledOnceWith(
      {additions: [], updates: [], removals: []},
      jasmine.anything()
    )
  })
})
