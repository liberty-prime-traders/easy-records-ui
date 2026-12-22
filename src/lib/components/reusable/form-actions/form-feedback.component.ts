import {Component, computed, inject} from '@angular/core'
import {ProgressSpinner} from 'primeng/progressspinner'
import {Tag} from 'primeng/tag'
import {FormAction} from '../../../utils/types/form-action.enum'
import {ProcessingStatus} from '../../../utils/types/processing-status.enum'
import {ErrorSummaryComponent} from '../error-summary/error-summary.component'
import {FormActionsDirective} from './form-actions.directive'

@Component({
  selector: 'esr-form-feedback',
  templateUrl: 'form-feedback.component.html',
  imports: [ErrorSummaryComponent, ProgressSpinner, Tag]
})
export class FormFeedbackComponent {
  readonly formActions = inject(FormActionsDirective)

  protected readonly FormAction = FormAction
  protected readonly ProcessingStatus = ProcessingStatus

  readonly visibleFailureMessages = computed(() =>
    this.formActions.visibleProcessingStatus() === ProcessingStatus.FAILURE
      ? this.formActions.failureMessages() ?? []
      : []
  )

  readonly visibleFailureMessageParts = computed(() =>
    this.formActions.visibleProcessingStatus() === ProcessingStatus.FAILURE
      ? this.formActions.failureMessageParts()
      : undefined
  )
}
