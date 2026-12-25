import {PurchaseActivityDetailsPipe} from './purchase-activity-details.pipe'

describe('PurchaseActivityDetailsPipe', () => {
  const pipe = new PurchaseActivityDetailsPipe()

  it('formats simple and nested values without raw JSON', () => {
    const details = pipe.transform({
      lineCount: 2,
      wasOrdered: true,
      before: {supplierId: 'abc', notes: null},
      scannedProducts: ['Milk', 'Bread'],
    })

    expect(details).toEqual([
      {label: 'Line Count', value: '2'},
      {label: 'Was Ordered', value: 'Yes'},
      {label: 'Before', value: 'Supplier Id: abc'},
      {label: 'Scanned Products', value: 'Milk, Bread'},
    ])
  })

  it('returns no details when none are recorded', () => {
    expect(pipe.transform(null)).toEqual([])
    expect(pipe.transform({})).toEqual([])
  })
})
