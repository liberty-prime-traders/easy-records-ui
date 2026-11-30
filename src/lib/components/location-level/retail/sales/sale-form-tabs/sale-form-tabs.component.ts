import {CurrencyPipe} from '@angular/common'
import {Component, computed, effect, inject, linkedSignal, signal, untracked} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {Badge} from 'primeng/badge'
import {ButtonDirective} from 'primeng/button'
import {Tab, TabList, TabPanel, TabPanels, Tabs} from 'primeng/tabs'
import {Textarea} from 'primeng/textarea'
import {SaleActivityService} from '../../../../../api/location-level/retail/sale_activity/sale-activity.service'
import {
  RemovedSaleLine,
  SaleSessionKind
} from '../../../../../api/location-level/retail/sale_session/sale-session.model'
import {SaleSessionService} from '../../../../../api/location-level/retail/sale_session/sale-session.service'
import {SaleFormContext} from '../form-utils/sale-form-context'
import {SaleActivityLogComponent} from '../sale-activity-log/sale-activity-log.component'
import {SaleLinesComponent} from '../sale-lines/sale-lines.component'

export enum SaleFormTab {
  LINES = 'lines',
  NOTES = 'notes',
  ACTIVITY = 'activity',
}

@Component({
  selector: 'esr-sale-form-tabs',
  templateUrl: 'sale-form-tabs.component.html',
  imports: [
    Tabs, TabList, Tab, TabPanels,
    TabPanel, Badge, ButtonDirective,
    CurrencyPipe, SaleLinesComponent,
    Textarea, FormsModule,
    SaleActivityLogComponent,
  ]
})
export class SaleFormTabsComponent {
  private readonly context = inject(SaleFormContext)
  private readonly saleSessionService = inject(SaleSessionService)
  private readonly saleActivityService = inject(SaleActivityService)

  readonly saleFormTab = SaleFormTab

  readonly saleSession = this.context.saleSession
  readonly saleLineCount = computed(() => this.saleSession().saleLines.length)
  readonly isPendingConsolidation = computed(() => this.saleSession().kind === SaleSessionKind.PENDING_CONSOLIDATION)
  readonly notesText = linkedSignal(() => this.saleSession().notes ?? '')
  readonly removedLines = computed(() => this.saleSession().removedSaleLines)
  readonly activityCount = this.saleActivityService.selectCount
  readonly activityLoaded = this.saleActivityService.isLoaded

  private readonly activeTab = signal<string | number | undefined>(SaleFormTab.LINES)

  constructor() {
    effect(() => {
      if (this.activeTab() !== SaleFormTab.ACTIVITY) return
      const sessionId = this.saleSession().id
      untracked(() => this.saleActivityService.loadActivityOnce(sessionId))
    })
  }

  onTabChange(value: string | number | undefined) {
    this.activeTab.set(value)
  }

  restore(removedLine: RemovedSaleLine) {
    this.saleSessionService.restoreRemovedLine(removedLine.identity, {onSuccess: this.context.loadSession})
  }

  saveNotes() {
    const trimmedNotes = this.notesText().trim()
    this.notesText.set(trimmedNotes)
    if (trimmedNotes === (this.saleSession().notes ?? '')) return
    this.saleSessionService.updateHeader({notes: trimmedNotes}, {onSuccess: this.context.loadSession})
  }
}
