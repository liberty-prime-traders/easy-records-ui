import {signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {MessageService} from 'primeng/api'
import {PurchaseService} from '../../../../../../api/location-level/retail/purchase/purchase.service'
import {PurchaseSessionSummaryService} from '../../../../../../api/location-level/retail/purchase_session/purchase-session-summary.service'
import {PurchaseSessionService} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {PurchaseFlowModeService} from '../../purchase-flow-mode.service'
import {PurchasesFilterState} from '../../purchases-filter/purchases-filter.state'
import {PurchaseFormContext} from './purchase-form-context'
import {PurchaseFormMode} from './purchase-form-mode.enum'
import {PurchaseFormNavigator} from './purchase-form-navigator'

describe('PurchaseFormNavigator flow switch', () => {
  let navigator: PurchaseFormNavigator
  let startLegacyPurchase: jest.Mock
  let loadSession: jest.Mock
  let getMySessions: jest.Mock
  let sessionFlowEnabled: ReturnType<typeof signal<boolean>>

  beforeEach(() => {
    startLegacyPurchase = jest.fn()
    loadSession = jest.fn()
    getMySessions = jest.fn()
    sessionFlowEnabled = signal(false)
    TestBed.configureTestingModule({
      providers: [
        PurchaseFormNavigator,
        {
          provide: PurchaseFormContext,
          useValue: {
            startLegacyPurchase,
            loadSession,
            hideForm: jest.fn()
          }
        },
        {
          provide: PurchaseFlowModeService,
          useValue: {isSessionFlow: sessionFlowEnabled}
        },
        {
          provide: PurchaseSessionService,
          useValue: {startNewSession: jest.fn(), acquireSession: jest.fn(), markPurchaseResultsFresh: jest.fn()}
        },
        {
          provide: PurchaseSessionSummaryService,
          useValue: {
            getMySessions,
            selectCount: signal(0),
            refetch: jest.fn(),
            abandonSession: jest.fn()
          }
        },
        {
          provide: PurchaseService,
          useValue: {applyResponse: jest.fn()}
        },
        {
          provide: PurchasesFilterState,
          useValue: {refreshResults: jest.fn()}
        },
        {
          provide: MessageService,
          useValue: {add: jest.fn()}
        }
      ]
    })
    navigator = TestBed.inject(PurchaseFormNavigator)
  })

  it('opens a legacy new purchase without fetching unsaved sessions when the switch is off', () => {
    navigator.openForNewPurchase()

    expect(startLegacyPurchase).toHaveBeenCalledTimes(1)
    expect(loadSession).not.toHaveBeenCalled()
    expect(getMySessions).not.toHaveBeenCalled()
    expect(navigator.mode()).toBe(PurchaseFormMode.FORM)
  })

  it('opens the session flow and checks unsaved sessions when the switch is on', () => {
    sessionFlowEnabled.set(true)

    navigator.openForNewPurchase()

    expect(loadSession).toHaveBeenCalledTimes(1)
    expect(getMySessions).toHaveBeenCalledTimes(1)
    expect(startLegacyPurchase).not.toHaveBeenCalled()
  })
})
