import {Component, computed, inject, input, output, signal} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {Message} from 'primeng/message'
import {ProgressSpinner} from 'primeng/progressspinner'
import {FormAction} from '../../../utils/types/form-action.enum'
import {FormActionsDirective} from './form-actions.directive'

@Component({
  selector: 'esr-delete-action',
  templateUrl: 'delete-action.component.html',
  imports: [ButtonDirective, Message, ProgressSpinner]
})
export class DeleteActionComponent {
  readonly formActions = inject(FormActionsDirective)

  readonly label = input('Delete')
  readonly warning = input('Are you sure you want to delete this record?')
  readonly inProgressMessage = input('Deleting...')
  readonly disabled = input(false)
  readonly confirmed = output<void>()

  readonly confirmationIsActive = signal(false)

  readonly deleteIsInProgress = computed(() =>
    this.formActions.processingIsUnderway() && this.formActions.latestAction() === FormAction.DELETE
  )

  confirm() {
    this.formActions.latestAction.set(FormAction.DELETE)
    this.confirmationIsActive.set(false)
    this.confirmed.emit()
  }
}
