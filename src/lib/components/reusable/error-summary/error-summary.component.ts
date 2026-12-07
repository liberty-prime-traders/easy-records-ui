import {Component, computed, input} from '@angular/core'
import {ValidationError} from '@angular/forms/signals'
import {toErrorMessages} from '../../../utils/form-validation'

@Component({
  selector: 'esr-error-summary',
  styles: `
    ul {
      padding-inline-start: 20px
    }
  `,
  template: `
    @if (errorMessages().length > 0) {
      <ul>
        @for(message of errorMessages(); track message) {
          <li class="error-message pl-0">{{ message }}</li>
        }
      </ul>
    }
  `,
  imports: []
})
export class ErrorSummaryComponent<T> {
  readonly signalFormErrors = input<ValidationError.WithFieldTree[]>()
  readonly fieldMap = input<Map<keyof T, string>>()
  readonly regularErrorMessages = input<string[] | undefined>([])

  readonly errorMessages = computed(() => {
    const messages = this.regularErrorMessages() ?? []
    const fieldMap = this.fieldMap()

    const allMessages = fieldMap
      ? messages.concat(toErrorMessages(fieldMap, this.signalFormErrors()))
      : messages

    const seen = new Set<string>()

    return allMessages.filter(message => {
      const key = message.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

      if (seen.has(key)) return false

      seen.add(key)
      return true
    })
  })

}
