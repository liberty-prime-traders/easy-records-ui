import {Component, inject, OnInit} from '@angular/core'
import {MessageService} from 'primeng/api'
import {OrganizationModuleService} from '../../../../api/organization-level/core/module/module.service'
import {Module} from '../../../../api/platform-level/organization/module.enum'
import {parseError} from '../../../../utils/errors'
import {ModuleGridComponent} from './module-grid/module-grid.component'

@Component({
  selector: 'esr-organization-modules',
  templateUrl: 'organization-modules.component.html',
  imports: [ModuleGridComponent]
})
export class OrganizationModulesComponent implements OnInit {
  private readonly messageService = inject(MessageService)
  private readonly organizationModuleService = inject(OrganizationModuleService)

  readonly modules = this.organizationModuleService.selectAll
  readonly loading = this.organizationModuleService.selectLoading

  ngOnInit() {
    this.organizationModuleService.fetch()
  }

  activate(module: Module) {
    this.organizationModuleService.activate(module, {onFail: error => this.showFailure(error)})
  }

  deactivate(module: Module) {
    this.organizationModuleService.deactivate(module, {onFail: error => this.showFailure(error)})
  }

  private showFailure(error: unknown) {
    this.messageService.add({severity: 'error', summary: 'Module Change Failed', detail: parseError(error).join(' ')})
  }
}
