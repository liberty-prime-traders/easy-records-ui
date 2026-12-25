import {signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {MessageService} from 'primeng/api'
import {PurchaseSearchResult} from '../../../../../../api/location-level/retail/purchase/purchase-search-result.model'
import {PurchaseService} from '../../../../../../api/location-level/retail/purchase/purchase.service'
import {PurchaseSessionSummaryService} from '../../../../../../api/location-level/retail/purchase_session/purchase-session-summary.service'
import {PurchaseSessionService} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {PurchaseFormContext} from '../../purchase-form/form-utils/purchase-form-context'
import {PurchasesFilterState} from '../../purchases-filter/purchases-filter.state'
import {PurchaseSessionFormContext} from './purchase-session-form-context'
import {PurchaseSessionFormMode} from './purchase-session-form-mode.enum'
import {PurchaseSessionNavigator} from './purchase-session-navigator'

describe('PurchaseSessionNavigator', () => {
  let navigator: PurchaseSessionNavigator
  let loadSession: jest.Mock
  let hideSessionForm: jest.Mock
  let initializeConfirmedForm: jest.Mock
  let hideConfirmedForm: jest.Mock
  let applyResponse: jest.Mock
  let getMySessions: jest.Mock
  let summaryLoading: ReturnType<typeof signal<boolean>>
  let unsavedSessionCount: ReturnType<typeof signal<number>>

  beforeEach(() => {
    loadSession = jest.fn()
    hideSessionForm = jest.fn()
    initializeConfirmedForm = jest.fn()
    hideConfirmedForm = jest.fn()
    applyResponse = jest.fn()
    getMySessions = jest.fn(callbacks => callbacks.onSuccess())
    summaryLoading = signal(false)
    unsavedSessionCount = signal(0)
    TestBed.configureTestingModule({
      providers: [
        PurchaseSessionNavigator,
        {provide: PurchaseSessionFormContext, useValue: {loadSession, hideForm: hideSessionForm}},
        {
          provide: PurchaseFormContext,
          useValue: {initializeForm: initializeConfirmedForm, hideForm: hideConfirmedForm}
        },
        {
          provide: PurchaseSessionService,
          useValue: {startNewSession: jest.fn(), acquireSession: jest.fn()}
        },
        {
          provide: PurchaseSessionSummaryService,
          useValue: {
            getMySessions,
            selectCount: unsavedSessionCount,
            selectLoading: summaryLoading,
            refetch: jest.fn(),
            abandonSession: jest.fn()
          }
        },
        {provide: PurchaseService, useValue: {applyResponse}},
        {provide: PurchasesFilterState, useValue: {refreshResults: jest.fn()}},
        {provide: MessageService, useValue: {add: jest.fn()}}
      ]
    })
    navigator = TestBed.inject(PurchaseSessionNavigator)
  })

  it('opens an empty form for a new purchase when the user has no unsaved purchases', () => {
    navigator.openForNewPurchase()

    expect(loadSession).toHaveBeenCalledTimes(1)
    expect(getMySessions).toHaveBeenCalledTimes(1)
    expect(navigator.mode()).toBe(PurchaseSessionFormMode.FORM)
  })

  it('offers the unsaved purchases before a new purchase when the user has some', () => {
    unsavedSessionCount.set(2)

    navigator.openForNewPurchase()

    expect(navigator.mode()).toBe(PurchaseSessionFormMode.PICKER)
  })

  it('ignores another new purchase click while the unsaved purchases are loading', () => {
    summaryLoading.set(true)

    navigator.openForNewPurchase()

    expect(getMySessions).not.toHaveBeenCalled()
    expect(loadSession).not.toHaveBeenCalled()
  })

  it('opens the form once when the unsaved purchases check is already running', () => {
    let finishCheck: (() => void) | undefined
    getMySessions.mockImplementation(callbacks => {
      finishCheck = () => callbacks.onSuccess()
    })

    navigator.openForNewPurchase()
    summaryLoading.set(true)
    navigator.openForNewPurchase()
    finishCheck?.()

    expect(getMySessions).toHaveBeenCalledTimes(1)
    expect(loadSession).toHaveBeenCalledTimes(1)
    expect(navigator.mode()).toBe(PurchaseSessionFormMode.FORM)
  })

  it('opens a confirmed purchase in the confirmed purchase form without loading a session', () => {
    const confirmedPurchase = {id: 'purchase-1'} as PurchaseSearchResult

    navigator.openConfirmedPurchase(confirmedPurchase)

    expect(applyResponse).toHaveBeenCalledWith(confirmedPurchase)
    expect(initializeConfirmedForm).toHaveBeenCalledWith(confirmedPurchase)
    expect(loadSession).not.toHaveBeenCalled()
  })

  it('closing the form hides both the session form and the confirmed purchase form', () => {
    navigator.closeForm()

    expect(hideSessionForm).toHaveBeenCalledTimes(1)
    expect(hideConfirmedForm).toHaveBeenCalledTimes(1)
    expect(navigator.mode()).toBe(PurchaseSessionFormMode.FORM)
  })
})
