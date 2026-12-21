import {EntityId} from '@ngrx/signals/entities'

export interface ApiRequestConfig {
  upsertOnSuccess?: boolean
  upsertResponseOnDelete?: boolean
  cancelsPreviousInFlight?: boolean
  urlSuffix: string
  urlPrefix: string
}

export interface ApiRequestContext {
  id?: EntityId
  config?: Partial<ApiRequestConfig>
}
