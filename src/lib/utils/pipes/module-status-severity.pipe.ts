import {Pipe, PipeTransform} from '@angular/core'
import {ModuleStatus} from '../../api/organization-level/core/module/module-status.enum'
import {LibertySeverity} from '../types/severity'

@Pipe({name: 'moduleStatusSeverity'})
export class ModuleStatusSeverityPipe implements PipeTransform {
  transform(status?: ModuleStatus): LibertySeverity {
    switch (status) {
    case ModuleStatus.ACTIVE:
      return LibertySeverity.SUCCESS
    case ModuleStatus.INACTIVE:
      return LibertySeverity.SECONDARY
    default:
      return LibertySeverity.WARN
    }
  }
}
