import {HttpClient} from '@angular/common/http'
import {inject, Injectable} from '@angular/core'
import {Observable} from 'rxjs'
import {first} from 'rxjs/operators'
import {CacheClearResponse} from './cache-clear-response.model'

@Injectable({providedIn: 'root'})
export class CacheAdminService {
  private readonly httpClient = inject(HttpClient)

  // An empty list clears every organization
  clearCaches$(organizationIds: string[]): Observable<CacheClearResponse> {
    return this.httpClient
      .post<CacheClearResponse>('/secured/cache-admin/clear', {organizationIds})
      .pipe(first())
  }
}
