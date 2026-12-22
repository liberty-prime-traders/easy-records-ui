import {computed, Directive, input, linkedSignal, signal} from '@angular/core'
import {FieldState} from '@angular/forms/signals'
import {MessageParts} from '../../../utils/types/message-parts.model'
import {FormAction} from '../../../utils/types/form-action.enum'
import {ProcessingStatus} from '../../../utils/types/processing-status.enum'

interface ProcessingStatusSnapshot {
  status: ProcessingStatus | undefined | null
  value: unknown
}

@Directive({
  selector: '[esrFormActions]',
  exportAs: 'esrFormActions'
})
export class FormActionsDirective {
  readonly signalForm = input.required<FieldState<unknown>>()
  readonly processingStatus = input<ProcessingStatus | undefined | null>(ProcessingStatus.IDLE)
  readonly fieldMap = input<Map<string, string>>()
  readonly failureMessages = input<string[]>()
  readonly failureMessageParts = input<MessageParts>()
  readonly saveInProgressMessage = input('Saving...')
  readonly successMessage = input('Success')

  readonly latestAction = signal<FormAction | undefined>(undefined)

  readonly processingIsUnderway = computed(() => this.processingStatus() === ProcessingStatus.IN_PROGRESS)

  private readonly settledStatusIsTouched = linkedSignal<ProcessingStatusSnapshot, boolean>({
    source: () => ({status: this.processingStatus(), value: this.signalForm().value()}),
    computation: (current, previous) => {
      if (!previous || previous.source.status !== current.status) return false
      const statusIsSettled = current.status === ProcessingStatus.SUCCESS || current.status === ProcessingStatus.FAILURE
      return previous.value || (statusIsSettled && current.value !== previous.source.value)
    }
  })

  readonly visibleProcessingStatus = computed(() =>
    this.settledStatusIsTouched() ? ProcessingStatus.IDLE : this.processingStatus()
  )

  readonly saveIsDisabled = computed(() => {
    const form = this.signalForm()
    return form.invalid() || !form.dirty() || this.processingIsUnderway()
  })

  readonly resetIsDisabled = computed(() => !this.signalForm().dirty() || this.processingIsUnderway())
}
