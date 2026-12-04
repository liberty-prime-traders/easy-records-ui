import {HttpClient} from '@angular/common/http'
import {inject, signal} from '@angular/core'
import {finalize, Subscription, throwError} from 'rxjs'
import {catchError, tap} from 'rxjs/operators'
import {ApiCallbacks} from '../../../util/base-api/api-callbacks'

export abstract class AdminDataFixRequestService<RESPONSE = void> {
  private readonly httpClient = inject(HttpClient)
  private readonly requestInProgress = signal(false)
  readonly isLoading = this.requestInProgress.asReadonly()

  protected abstract readonly path: string

  run(callbacks: ApiCallbacks<RESPONSE>): Subscription {
    this.requestInProgress.set(true)
    return this.httpClient.post<RESPONSE>(this.path, {}).pipe(
      tap((response) => callbacks.onSuccess?.(response)),
      catchError((error) => {
        callbacks.onFail?.(error)
        return throwError(() => error)
      }),
      finalize(() => this.requestInProgress.set(false))
    ).subscribe()
  }
}
