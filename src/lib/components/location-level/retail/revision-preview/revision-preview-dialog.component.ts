import {CurrencyPipe, NgClass} from '@angular/common'
import {Component, computed, input, model, output} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {Dialog} from 'primeng/dialog'
import {TableModule} from 'primeng/table'
import {Tab, TabList, TabPanel, TabPanels, Tabs} from 'primeng/tabs'
import {Tag} from 'primeng/tag'
import {RevisionPreview} from '../../../../api/location-level/retail/revision-preview/revision-preview.model'
import {RevisionPreviewSeverity} from '../../../../api/location-level/retail/revision-preview/revision-preview-severity.enum'
import {EmptyRowComponent} from '../../../reusable/empty-row/empty-row.component'
import {MoneyComponent} from '../../../reusable/money.component'

interface SeverityDisplay {
  label: string
  tagSeverity: 'danger' | 'warn' | 'info'
}

@Component({
  selector: 'esr-revision-preview-dialog',
  templateUrl: 'revision-preview-dialog.component.html',
  imports: [
    ButtonDirective,
    CurrencyPipe,
    Dialog,
    EmptyRowComponent,
    Tab,
    TabList,
    TabPanel,
    TabPanels,
    Tabs,
    TableModule,
    Tag,
    NgClass,
    MoneyComponent
  ]
})
export class RevisionPreviewDialogComponent {
  readonly preview = input.required<RevisionPreview>()
  readonly headerText = input.required<string>()
  readonly saving = input(false)

  readonly visible = model(false)
  readonly saveRequested = output()

  private readonly ledgerLines = computed(() => this.preview().ledgerEntries.flatMap(entry => entry.lines))
  readonly totalDebit = computed(() => this.ledgerLines().reduce((total, line) => total + (line.debit ?? 0), 0))
  readonly totalCredit = computed(() => this.ledgerLines().reduce((total, line) => total + (line.credit ?? 0), 0))

  readonly severityDisplay: Record<string, SeverityDisplay> = {
    [RevisionPreviewSeverity.BLOCKS_SAVE]: {label: 'Blocks save', tagSeverity: 'danger'},
    [RevisionPreviewSeverity.WARNING]: {label: 'Warning', tagSeverity: 'warn'},
    [RevisionPreviewSeverity.NOTE]: {label: 'Note', tagSeverity: 'info'}
  }

  close() {
    this.visible.set(false)
  }
}
