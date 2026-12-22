import {HttpClient} from '@angular/common/http'
import {computed, inject, Injectable, Injector} from '@angular/core'
import {toObservable} from '@angular/core/rxjs-interop'
import {Observable, of} from 'rxjs'
import {filter, first, map} from 'rxjs/operators'
import {SessionContextService} from '../../../../utils/services/session-context.service'
import {ProcessingStatus} from '../../../../utils/types/processing-status.enum'
import {FetchService} from '../../../util/base-api/fetch-service'
import {HeldModules} from './held-modules.model'
import {HeldModulesStore} from './held-modules.store'

@Injectable({providedIn: 'root'})
export class HeldModulesService extends FetchService<HeldModules> {
  private readonly sessionContextService = inject(SessionContextService)
  private readonly injector = inject(Injector)

  readonly heldModules = computed<HeldModules | null>(() => this.selectFirst() ?? null)

  constructor(protected override readonly store: HeldModulesStore) {
    super(store, inject(HttpClient))
  }

  // Waits on the processing status, not on loading: a request held back by a sign-in prompt has not set loading yet.
  ensureLoaded$(): Observable<void> {
    if (!this.hasSelectedOrganization() || this.selectFirst()) {
      return of(undefined)
    }
    if (this.selectProcessingStatus() !== ProcessingStatus.IN_PROGRESS) {
      this.refresh()
    }
    return toObservable(this.selectProcessingStatus, {injector: this.injector}).pipe(
      filter(processingStatus => processingStatus !== ProcessingStatus.IN_PROGRESS),
      first(),
      map(() => undefined)
    )
  }

  refresh(): void {
    if (!this.hasSelectedOrganization()) {
      return
    }
    this.setProcessingStatus(ProcessingStatus.IN_PROGRESS)
    this.refetchRequest({})
  }

  private hasSelectedOrganization(): boolean {
    return this.sessionContextService.selectedOrganization() !== null
  }
}
