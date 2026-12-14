import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting, TestRequest} from '@angular/common/http/testing'
import {fakeAsync, TestBed, tick} from '@angular/core/testing'
import {Subscription} from 'rxjs'
import {ProductStatus} from '../../../../api/cross-tier/retail/product/product-status.enum'
import {OrganizationProduct} from '../../../../api/organization-level/retail/product/organization-product.model'
import {PageResponse} from '../../../../api/util/paginated-api/page-response.model'
import {OrganizationProductFilterService} from './organization-product-filter.service'

describe('OrganizationProductFilterService in client-side mode', () => {
  let organizationProductFilterService: OrganizationProductFilterService
  let httpTestingController: HttpTestingController
  let filterSubscription: Subscription

  const filterDebounceMillis = 1000
  const isProductSearch = (testRequest: {url: string}) => testRequest.url.endsWith('products/search')
  const clientSidePage = (): PageResponse<OrganizationProduct> =>
    ({contents: [], currentCursor: '', hasMore: false, requireClientSideFilter: true})

  const searchedStatuses = (testRequest: TestRequest) => testRequest.request.body.parameters.statusList

  const filterByStatuses = (statusList: ProductStatus[]) => {
    organizationProductFilterService.filterForm.controls['statusList'].setValue(statusList)
    tick(filterDebounceMillis)
  }

  beforeEach(fakeAsync(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]})
    organizationProductFilterService = TestBed.inject(OrganizationProductFilterService)
    httpTestingController = TestBed.inject(HttpTestingController)
    filterSubscription = organizationProductFilterService.applyFilters$.subscribe()
    tick(filterDebounceMillis)
    const firstSearch = httpTestingController.expectOne(isProductSearch)
    expect(searchedStatuses(firstSearch)).toEqual([ProductStatus.ACTIVE])
    firstSearch.flush(clientSidePage())
  }))

  afterEach(() => {
    filterSubscription.unsubscribe()
    httpTestingController.verify()
  })

  it('reloads when the status filter asks for a status the loaded products were not fetched with', fakeAsync(() => {
    filterByStatuses([ProductStatus.ACTIVE, ProductStatus.DISCONTINUED])

    const widenedSearch = httpTestingController.expectOne(isProductSearch)
    expect(searchedStatuses(widenedSearch)).toEqual([ProductStatus.ACTIVE, ProductStatus.DISCONTINUED])
    widenedSearch.flush(clientSidePage())
  }))

  it('filters on the client when the status filter only narrows the loaded statuses', fakeAsync(() => {
    filterByStatuses([ProductStatus.ACTIVE, ProductStatus.DISCONTINUED])
    httpTestingController.expectOne(isProductSearch).flush(clientSidePage())

    filterByStatuses([ProductStatus.DISCONTINUED])

    httpTestingController.expectNone(isProductSearch)
  }))
})
