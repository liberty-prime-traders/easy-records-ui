import {computed, Injectable, signal} from '@angular/core'
import {EntityId} from '@ngrx/signals/entities'
import {BaseService} from '../../../util/base-api/base.service'
import {PurchaseActivityEntry} from './purchase-activity.model'
import {PurchaseActivityStore} from './purchase-activity.store'

@Injectable({providedIn: 'root'})
export class PurchaseActivityService extends BaseService<PurchaseActivityEntry> {

  constructor(protected override readonly store: PurchaseActivityStore) {
    super(store)
  }

  private readonly loadedSessionId = signal<EntityId | null>(null)
  readonly isLoaded = computed(() => this.loadedSessionId() !== null)

  loadActivityOnce(sessionId: EntityId) {
    if (!sessionId || this.loadedSessionId() === sessionId) return
    this.refreshActivity(sessionId)
  }

  refreshIfLoaded(sessionId: EntityId) {
    if (this.loadedSessionId() === sessionId) {
      this.refreshActivity(sessionId)
      return
    }
    this.clear()
  }

  clear() {
    this.loadedSessionId.set(null)
    this.resetStoreAndClearCache()
  }

  private refreshActivity(sessionId: EntityId) {
    this.loadedSessionId.set(sessionId)
    this.refetchRequest({params: {pathSuffix: `${sessionId}/activity`}})
  }
}
