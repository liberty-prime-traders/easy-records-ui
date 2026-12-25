import {TestBed} from '@angular/core/testing'
import {LocalStorageService} from '../../../../utils/services/local-storage.service'
import {LocalStorageKey} from '../../../../utils/types/local-storage-key.enum'
import {PurchaseFlowMode, PurchaseFlowModeService} from './purchase-flow-mode.service'

describe('PurchaseFlowModeService', () => {
  beforeEach(() => {
    localStorage.clear()
    TestBed.resetTestingModule()
  })

  it('uses the configured session flow when no override is stored', () => {
    const service = TestBed.inject(PurchaseFlowModeService)

    expect(service.mode()).toBe(PurchaseFlowMode.SESSION)
    expect(service.isSessionFlow()).toBe(true)
  })

  it('uses a stored legacy override instead of the configured flow', () => {
    TestBed.inject(LocalStorageService).setItem(LocalStorageKey.PURCHASE_FLOW_MODE, PurchaseFlowMode.LEGACY)

    const service = TestBed.inject(PurchaseFlowModeService)

    expect(service.mode()).toBe(PurchaseFlowMode.LEGACY)
    expect(service.isSessionFlow()).toBe(false)
  })

  it('persists a mode change and can return to the configured mode', () => {
    const service = TestBed.inject(PurchaseFlowModeService)

    service.setMode(PurchaseFlowMode.LEGACY)

    expect(service.isSessionFlow()).toBe(false)
    expect(localStorage.getItem(LocalStorageKey.PURCHASE_FLOW_MODE)).toBe(PurchaseFlowMode.LEGACY)

    service.resetToConfiguredMode()

    expect(service.isSessionFlow()).toBe(true)
    expect(localStorage.getItem(LocalStorageKey.PURCHASE_FLOW_MODE)).toBeNull()
  })
})
