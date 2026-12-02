import {Component, computed, effect, inject, OnInit, signal} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {EntityId} from '@ngrx/signals/entities'
import {MessageService} from 'primeng/api'
import {Select} from 'primeng/select'
import {LocationService} from '../../../../api/organization-level/core/location/location.service'
import {LocationModulesService} from '../../../../api/organization-level/core/module/location-modules.service'
import {Module} from '../../../../api/platform-level/organization/module.enum'
import {parseError} from '../../../../utils/errors'
import {ModuleGridComponent} from './module-grid/module-grid.component'

@Component({
  selector: 'esr-location-modules',
  templateUrl: 'location-modules.component.html',
  imports: [
    FormsModule,
    ModuleGridComponent,
    Select
  ]
})
export class LocationModulesComponent implements OnInit {
  private readonly messageService = inject(MessageService)
  private readonly locationService = inject(LocationService)
  private readonly locationModulesService = inject(LocationModulesService)

  readonly locations = this.locationService.selectAll
  readonly loading = this.locationModulesService.selectLoading
  readonly selectedLocationId = signal<EntityId | null>(null)

  readonly selectedLocation = computed(() =>
    this.locations().find(location => location.id === this.selectedLocationId())
  )

  private readonly locationModules = computed(() => {
    const locationId = this.selectedLocationId()
    return locationId === null ? undefined : this.locationModulesService.selectForId(locationId)
  })

  readonly modules = computed(() => this.locationModules()?.modules ?? [])

  constructor() {
    effect(() => {
      const firstLocation = this.locations()[0]
      if (this.selectedLocationId() === null && firstLocation) {
        this.pickLocation(firstLocation.id)
      }
    })
  }

  ngOnInit() {
    this.locationService.fetch()
  }

  pickLocation(locationId: EntityId) {
    this.selectedLocationId.set(locationId)
    this.locationModulesService.fetchForLocation(locationId)
  }

  activate(module: Module) {
    const locationId = this.selectedLocationId()
    if (locationId !== null) {
      this.locationModulesService.activate(locationId, module, {onFail: error => this.showFailure(error)})
    }
  }

  deactivate(module: Module) {
    const locationId = this.selectedLocationId()
    if (locationId !== null) {
      this.locationModulesService.deactivate(locationId, module, {onFail: error => this.showFailure(error)})
    }
  }

  private showFailure(error: unknown) {
    this.messageService.add({severity: 'error', summary: 'Module Change Failed', detail: parseError(error).join(' ')})
  }
}
