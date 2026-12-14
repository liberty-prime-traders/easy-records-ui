import {Component, computed, inject, input, output} from '@angular/core'
import {EntityId} from '@ngrx/signals/entities'
import {ButtonDirective} from 'primeng/button'
import {
  OrganizationProductSearchService
} from '../../../../../api/organization-level/retail/product/organization-product-search.service'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'
import {OrganizationProductFormComponent} from '../product-form/organization-product-form.component'

@Component({
  selector: 'esr-organization-product-detail',
  templateUrl: 'organization-product-detail.component.html',
  imports: [
    ButtonDirective,
    LoadingContainerComponent,
    OrganizationProductFormComponent
  ]
})
export class OrganizationProductDetailComponent {
  private readonly organizationProductSearchService = inject(OrganizationProductSearchService)

  readonly productId = input.required<EntityId>()
  readonly closed = output<void>()

  readonly product = computed(() =>
    this.organizationProductSearchService.selectAll().find(product => product.id === this.productId())
  )
  readonly loading = this.organizationProductSearchService.selectLoading
}
