import {computed, Injectable, signal} from '@angular/core'
import {EntityId} from '@ngrx/signals/entities'
import {BaseService} from '../../../util/base-api/base.service'
import {SaleActivityEntry} from './sale-activity.model'
import {SaleActivityStore} from './sale-activity.store'

@Injectable({providedIn: 'root'})
export class SaleActivityService extends BaseService<SaleActivityEntry> {

  constructor(protected override readonly store: SaleActivityStore) {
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
    this.loadedSessionId.set(null)
    this.resetStoreAndClearCache()
  }

  private refreshActivity(sessionId: EntityId) {
    this.loadedSessionId.set(sessionId)
    this.refetchRequest({params: {pathSuffix: `${sessionId}/activity`}})
  }
}
