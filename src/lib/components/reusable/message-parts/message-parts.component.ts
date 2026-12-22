import {DatePipe} from '@angular/common'
import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core'
import {DateFormat} from '../../../utils/types/date-format.enum'
import {MessageBlockType, MessagePartModifier, MessageParts} from '../../../utils/types/message-parts.model'

const DATE_FORMAT_BY_MODIFIER = new Map<MessagePartModifier, DateFormat>([
  [MessagePartModifier.SHORT_DATE, DateFormat.SHORT_DATE],
  [MessagePartModifier.MEDIUM_DATE, DateFormat.MEDIUM_DATE],
  [MessagePartModifier.LONG_DATE, DateFormat.LONG_DATE],
  [MessagePartModifier.FULL_DATE, DateFormat.FULL_DATE]
])

@Component({
  selector: 'esr-message-parts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
  styles: `
    .bold {
      font-weight: 600;
    }

    .italic {
      font-style: italic;
    }
  `,
  template: `
    @for (group of renderedGroups(); track $index) {
      <div [class.mb-3]="!$last">
        @for (block of group; track $index) {
          @if (block.heading) {
            <p class="my-1 error-message">{{ block.heading }}</p>
          }
          @if (block.isList) {
            <ul class="my-1">
              @for (part of block.parts; track $index) {
                <li [class.bold]="part.isBold"
                    [class.italic]="part.isItalic"
                    [class.error-message]="part.isError">
                  {{ part.dateFormat ? (part.message | date: part.dateFormat : '') : part.message }}
                </li>
              }
            </ul>
          } @else {
            <p class="my-1">
              @for (part of block.parts; track $index) {
                <span [class.bold]="part.isBold"
                      [class.italic]="part.isItalic"
                      [class.error-message]="part.isError">
                  {{ part.dateFormat ? (part.message | date: part.dateFormat : '') : part.message }}
                </span>
              }
            </p>
          }
        }
      </div>
    }
  `
})
export class MessagePartsComponent {
  readonly messageParts = input.required<MessageParts>()

  protected readonly renderedGroups = computed(() =>
    this.messageParts().groups.map(group =>
      group.blocks.map(block => ({
        heading: block.heading,
        isList: block.type === MessageBlockType.LIST,
        parts: block.parts.map(part => ({
          message: part.message,
          isBold: part.modifiers.includes(MessagePartModifier.BOLD),
          isItalic: part.modifiers.includes(MessagePartModifier.ITALICS),
          dateFormat: this.dateFormatOf(part.modifiers),
          isError: part.modifiers.includes(MessagePartModifier.ERROR)
        }))
      }))
    )
  )

  private dateFormatOf(modifiers: MessagePartModifier[]): DateFormat | undefined {
    const dateModifier = modifiers.find(modifier => DATE_FORMAT_BY_MODIFIER.has(modifier))
    return dateModifier ? DATE_FORMAT_BY_MODIFIER.get(dateModifier) : undefined
  }
}
