import {Directive, inject, output} from '@angular/core'
import {FormActionsDirective} from './form-actions.directive'

@Directive({
  selector: 'button[esrResetAction]',
  host: {
    'type': 'button',
    '[disabled]': 'formActions.resetIsDisabled()',
    '(click)': 'activated.emit()'
  }
})
export class ResetActionDirective {
  readonly formActions = inject(FormActionsDirective)
  readonly activated = output<void>()
}
