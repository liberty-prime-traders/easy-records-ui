import {ExpenseFormDefinition} from './expense-form.definition'

describe('expense form definition', () => {
  it('creates stock-count expense rows with the source reference and selected payee', () => {
    const request = ExpenseFormDefinition.convertToStockCountRequest([
      {
        payeeContactId: 'payee-1',
        expenseTypeId: 'count-labour',
        amount: 1250,
        description: 'Cycle count support',
        expenseDate: new Date('2026-12-15T00:00:00'),
        payNow: false,
        addNote: false,
        paymentMethodId: '',
        paymentReference: '',
        paymentDate: null
      }
    ], 'SC-0001')

    expect(request.stockCountReference).toBe('SC-0001')
    expect(request.rows).toEqual([
      expect.objectContaining({
        payeeContactId: 'payee-1',
        expenseTypeId: 'count-labour',
        amount: 1250,
        description: 'Cycle count support'
      })
    ])
  })
})
