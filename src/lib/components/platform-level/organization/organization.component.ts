import {DatePipe} from '@angular/common'
import {Component, inject, signal} from '@angular/core'
import {MessageService} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {Divider} from 'primeng/divider'
import {TableModule} from 'primeng/table'
import {Tooltip} from 'primeng/tooltip'
import {CacheAdminService} from '../../../api/platform-level/cache-admin/cache-admin.service'
import {Organization} from '../../../api/platform-level/organization/organization.model'
import {OrganizationService} from '../../../api/platform-level/organization/organization.service'
import {NullSafePipe} from '../../../utils/pipes/null-safe.pipe'
import {BaseGridComponent} from '../../reusable/base-grid.component'
import {EmptyRowComponent} from '../../reusable/empty-row/empty-row.component'
import {GridFilterComponent} from '../../reusable/grid-filter/grid-filter.component'

@Component({
  selector: 'esr-organization',
  templateUrl: './organization.component.html',
  imports: [
    DatePipe,
    TableModule,
    NullSafePipe,
    GridFilterComponent,
    Divider,
    EmptyRowComponent,
    ButtonDirective,
    Tooltip
  ]
})
export class OrganizationComponent extends BaseGridComponent<OrganizationService> {
  private readonly organizationService = inject(OrganizationService)
  readonly organizations = this.organizationService.selectAll

  readonly apiService = this.organizationService

  private readonly cacheAdminService = inject(CacheAdminService)
  private readonly messageService = inject(MessageService)

  readonly selectedOrganizations = signal<Organization[]>([])
  readonly clearingCaches = signal(false)

  clearCaches() {
    const organizationIds = this.selectedOrganizations().map(organization => String(organization.id))
    this.clearingCaches.set(true)
    this.cacheAdminService.clearCaches$(organizationIds).subscribe({
      next: response => {
        this.clearingCaches.set(false)
        this.messageService.add({
          severity: 'success',
          summary: 'Caches Cleared',
          detail: `${response.organizationsCleared} organization(s), ${response.entriesEvicted} cache entries evicted`
        })
      },
      error: () => {
        this.clearingCaches.set(false)
        this.messageService.add({severity: 'error', summary: 'Clearing Caches Failed'})
      }
    })
  }
}
