import {computed, Injectable, signal} from '@angular/core'
import {EntityId} from '@ngrx/signals/entities'
import {Subscription} from 'rxjs'
import {BaseService} from '../../../util/base-api/base.service'
import {PurchaseActivityEntry} from './purchase-activity.model'
import {PurchaseActivityStore} from './purchase-activity.store'

@Injectable({providedIn: 'root'})
export class PurchaseActivityService extends BaseService<PurchaseActivityEntry> {

  constructor(protected override readonly store: PurchaseActivityStore) {
    super(store)
  }

  private readonly loadedSessionId = signal<EntityId | null>(null)
  private readonly failedSessionId = signal<EntityId | null>(null)
  private readonly activeSessionId = signal<EntityId | null>(null)
  private activitySubscription: Subscription | undefined
  private requestGeneration = 0
  readonly isLoaded = computed(() => this.loadedSessionId() !== null)
  readonly loadFailed = computed(() => this.failedSessionId() !== null)

  loadActivityOnce(sessionId: EntityId) {
    if (!sessionId || this.activeSessionId() === sessionId) return
    this.refreshActivity(sessionId)
  }

  refreshIfLoaded(sessionId: EntityId) {
    if (this.activeSessionId() === sessionId) {
      this.refreshActivity(sessionId)
      return
    }
    this.clear()
  }

  retry() {
    const failedSessionId = this.failedSessionId()
    if (failedSessionId) this.refreshActivity(failedSessionId)
  }

  clear() {
    this.requestGeneration++
    this.activitySubscription?.unsubscribe()
    this.activitySubscription = undefined
    this.activeSessionId.set(null)
    this.loadedSessionId.set(null)
    this.failedSessionId.set(null)
    this.resetStoreAndClearCache()
  }

  private refreshActivity(sessionId: EntityId) {
    this.activitySubscription?.unsubscribe()
    const generation = ++this.requestGeneration
    this.activeSessionId.set(sessionId)
    this.loadedSessionId.set(null)
    this.failedSessionId.set(null)
    this.activitySubscription = this.refetchRequest({
      params: {pathSuffix: `${sessionId}/activity`},
      callbacks: {
        onSuccess: () => {
          if (generation !== this.requestGeneration) return
          this.loadedSessionId.set(sessionId)
        },
        onFail: () => {
          if (generation !== this.requestGeneration) return
          this.loadedSessionId.set(null)
          this.failedSessionId.set(sessionId)
        }
      }
    })
  }
}
