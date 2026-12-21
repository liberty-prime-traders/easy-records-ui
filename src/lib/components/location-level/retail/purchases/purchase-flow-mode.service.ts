import {computed, inject, Injectable, signal} from '@angular/core'
import {environment} from '@environments/environment'
import {LocalStorageService} from '../../../../utils/services/local-storage.service'
import {LocalStorageKey} from '../../../../utils/types/local-storage-key.enum'

export enum PurchaseFlowMode {
  LEGACY = 'LEGACY',
  SESSION = 'SESSION'
}

@Injectable({providedIn: 'root'})
export class PurchaseFlowModeService {
  private readonly localStorageService = inject(LocalStorageService)
  private readonly _mode = signal(this.initialMode())

  readonly mode = this._mode.asReadonly()
  readonly isSessionFlow = computed(() => this._mode() === PurchaseFlowMode.SESSION)

  setMode(mode: PurchaseFlowMode) {
    this.localStorageService.setItem(LocalStorageKey.PURCHASE_FLOW_MODE, mode)
    this._mode.set(mode)
  }

  resetToConfiguredMode() {
    this.localStorageService.removeItem(LocalStorageKey.PURCHASE_FLOW_MODE)
    this._mode.set(this.configuredMode())
  }

  private initialMode(): PurchaseFlowMode {
    const storedMode = this.localStorageService.getItem<PurchaseFlowMode>(LocalStorageKey.PURCHASE_FLOW_MODE)
    if (storedMode === PurchaseFlowMode.LEGACY || storedMode === PurchaseFlowMode.SESSION) {
      return storedMode
    }
    return this.configuredMode()
  }

  private configuredMode(): PurchaseFlowMode {
    return environment.PURCHASE_SESSION_FLOW_ENABLED
      ? PurchaseFlowMode.SESSION
      : PurchaseFlowMode.LEGACY
  }
}
