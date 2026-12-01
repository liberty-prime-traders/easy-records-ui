import {HttpErrorResponse} from '@angular/common/http'
import {computed, Injectable, signal} from '@angular/core'
import {Subscription} from 'rxjs'
import {parseError} from '../../../../utils/errors'
import {Feature} from '../../../platform-level/platform-feature/feature.enum'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'
import {BaseService} from '../../../util/base-api/base.service'
import {OrganizationFeatureStatus} from './org-feature-status.enum'
import {OrganizationFeature} from './org-feature.model'
import {OrgFeatureStore} from './org-feature.store'

@Injectable({providedIn: 'root'})
export class OrgFeatureService extends BaseService<OrganizationFeature, Feature[]> {

  private readonly activationFailures = signal<string[]>([])
  readonly activationFailureMessages = this.activationFailures.asReadonly()

  readonly activeFeatures = computed(() =>
    this.selectAll().filter(f => f.status === OrganizationFeatureStatus.ACTIVE)
  )

  readonly isChartOfAccountsEnabled = computed(() => this.isActive(Feature.CHART_OF_ACCOUNTS))

  readonly isTaxEnabled = computed(() => this.isActive(Feature.TAX_CONFIGURATION))

  isActive(feature: Feature): boolean {
    return this.activeFeatures().some(organizationFeature => organizationFeature.feature === feature)
  }

  constructor(protected override readonly store: OrgFeatureStore) {
    super(store)
  }

  private onActivationError = (error: HttpErrorResponse) => {
    const errorBody = error?.error?.body as Array<string>
    this.activationFailures.set(errorBody ?? parseError(error))
  }

  activate(features: Feature[], callbacks?: ApiCallbacks<OrganizationFeature>): Subscription {
    this.activationFailures.set([])
    return this.postRequest({
      body: features,
      callbacks: {
        onSuccess: callbacks?.onSuccess,
        onFail: (error) => {
          this.onActivationError(error)
          callbacks?.onFail?.(error)
        }
      },
      config: {urlSuffix: 'activate'}
    })
  }

  deactivate(features: Feature[], callbacks?: ApiCallbacks<OrganizationFeature>): Subscription {
    return this.postRequest({body: features, callbacks, config: {urlSuffix: 'deactivate'}})
  }

}
