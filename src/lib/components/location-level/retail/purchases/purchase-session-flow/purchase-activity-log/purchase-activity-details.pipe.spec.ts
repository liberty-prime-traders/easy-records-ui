import {PurchaseActivityAction} from '../../../../../../api/location-level/retail/purchase_activity/purchase-activity.model'
import {PurchaseActivityDetailsPipe} from './purchase-activity-details.pipe'

describe('PurchaseActivityDetailsPipe', () => {
  const pipe = new PurchaseActivityDetailsPipe()

  it('formats simple and nested values without raw identifiers or JSON', () => {
    const details = pipe.transform({
      lineCount: 2,
      wasOrdered: true,
      before: {supplierId: 'abc', notes: 'Call first'},
      scannedProducts: ['Milk', 'Bread'],
    })

    expect(details).toEqual([
      {label: 'Line Count', value: '2'},
      {label: 'Was Ordered', value: 'Yes'},
      {label: 'Before', value: 'Notes: Call first'},
      {label: 'Scanned Products', value: 'Milk, Bread'},
    ])
  })

  it('labels line counts with the activity action', () => {
    const details = pipe.transform({count: 3}, PurchaseActivityAction.LINE_ADDED)

    expect(details).toEqual([{label: 'Products Added', value: '3'}])
  })

  it('hides internal identifiers and formats enum values as words', () => {
    const details = pipe.transform({supplierId: 'abc', status: 'DRAFT_SAVED'})

    expect(details).toEqual([{label: 'Status', value: 'Draft Saved'}])
  })

  it('returns no details when none are recorded', () => {
    expect(pipe.transform(null)).toEqual([])
    expect(pipe.transform({})).toEqual([])
  })
})
