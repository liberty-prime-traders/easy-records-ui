import {Component, computed, input} from '@angular/core'
import {ValidationError} from '@angular/forms/signals'
import {toErrorMessages} from '../../../utils/form-validation'
import {
  MessageBlock,
  MessageBlockType,
  MessagePartModifier,
  MessageParts
} from '../../../utils/types/message-parts.model'
import {MessagePartsComponent} from '../message-parts/message-parts.component'

@Component({
  selector: 'esr-error-summary',
  template: `
    @for (section of sections(); track $index) {
      <esr-message-parts class="block mb-3" [messageParts]="section"/>
    }
  `,
  imports: [MessagePartsComponent]
})
export class ErrorSummaryComponent<T> {
  readonly signalFormErrors = input<ValidationError.WithFieldTree[]>()
  readonly fieldMap = input<Map<keyof T, string>>()
  readonly regularErrorMessages = input<string[] | undefined>([])
  readonly messageParts = input<MessageParts>()

  readonly errorMessages = computed(() => {
    const failureMessages = this.messageParts() ? [] : (this.regularErrorMessages() ?? [])
    const fieldMap = this.fieldMap()

    const allMessages = fieldMap
      ? failureMessages.concat(toErrorMessages(fieldMap, this.signalFormErrors()))
      : failureMessages

    const seen = new Set<string>()

    return allMessages.filter(message => {
      const key = message.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

      if (seen.has(key)) return false

      seen.add(key)
      return true
    })
  })

  readonly sections = computed<MessageParts[]>(() => {
    const sections: MessageParts[] = []
    const listedMessages = this.errorMessages()
    const serverMessageParts = this.messageParts()

    if (listedMessages.length > 0) {
      sections.push(this.toListBlock(listedMessages))
    }

    if (serverMessageParts) {
      sections.push(serverMessageParts)
    }

    return sections
  })

  private toListBlock(messages: string[]): MessageParts {
    const messageList: MessageBlock = {
      type: MessageBlockType.LIST,
      parts: messages.map(message => ({message, modifiers: [MessagePartModifier.ERROR]}))
    }
    return {groups: [{blocks: [messageList]}]}
  }
}
