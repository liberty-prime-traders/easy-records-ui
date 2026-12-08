import {Directive, inject, output} from '@angular/core'
import {FormAction} from '../../../utils/types/form-action.enum'
import {FormActionsDirective} from './form-actions.directive'

@Directive({
  selector: 'button[esrSaveAction]',
  host: {
    'type': 'button',
    '[disabled]': 'formActions.saveIsDisabled()',
    '(click)': 'activate()'
  }
})
export class SaveActionDirective {
  readonly formActions = inject(FormActionsDirective)
  readonly activated = output<void>()

  activate() {
    this.formActions.latestAction.set(FormAction.SAVE)
    this.activated.emit()
  }
}
