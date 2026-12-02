import {DatePipe, NgClass} from '@angular/common'
import {Component, input, output, signal} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {Dialog} from 'primeng/dialog'
import {TableModule} from 'primeng/table'
import {TabsModule} from 'primeng/tabs'
import {Tag} from 'primeng/tag'
import {ModuleRemovalPolicy} from '../../../../../api/organization-level/core/module/module-removal-policy.enum'
import {ModuleState} from '../../../../../api/organization-level/core/module/module-state.model'
import {ModuleStatus} from '../../../../../api/organization-level/core/module/module-status.enum'
import {Module} from '../../../../../api/platform-level/organization/module.enum'
import {ModuleStatusSeverityPipe} from '../../../../../utils/pipes/module-status-severity.pipe'
import {NullSafePipe} from '../../../../../utils/pipes/null-safe.pipe'
import {PrettifyEnumPipe} from '../../../../../utils/pipes/prettify-enum.pipe'
import {EmptyRowComponent} from '../../../../reusable/empty-row/empty-row.component'
import {GridFilterComponent} from '../../../../reusable/grid-filter/grid-filter.component'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'

@Component({
  selector: 'esr-module-grid',
  templateUrl: 'module-grid.component.html',
  imports: [
    ButtonDirective,
    DatePipe,
    Dialog,
    EmptyRowComponent,
    GridFilterComponent,
    LoadingContainerComponent,
    ModuleStatusSeverityPipe,
    NullSafePipe,
    PrettifyEnumPipe,
    TableModule,
    TabsModule,
    Tag,
    NgClass
  ]
})
export class ModuleGridComponent {
  protected readonly ModuleStatus = ModuleStatus
  protected readonly ModuleRemovalPolicy = ModuleRemovalPolicy

  readonly title = input.required<string>()
  readonly subtitle = input<string>()
  readonly scopeLabel = input.required<string>()
  readonly modules = input.required<ModuleState[]>()
  readonly loading = input(false)

  readonly activate = output<Module>()
  readonly deactivate = output<Module>()

  readonly moduleToDeactivate = signal<ModuleState | null>(null)

  confirmDeactivate() {
    const moduleState = this.moduleToDeactivate()
    if (moduleState) {
      this.deactivate.emit(moduleState.key)
    }
    this.moduleToDeactivate.set(null)
  }
}
