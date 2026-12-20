import {AsyncPipe} from '@angular/common'
import {Component, computed, inject, input, output} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {DatePicker} from 'primeng/datepicker'
import {Checkbox} from 'primeng/checkbox'
import {Message} from 'primeng/message'
import {Select} from 'primeng/select'
import {IconField} from 'primeng/iconfield'
import {InputIcon} from 'primeng/inputicon'
import {InputText} from 'primeng/inputtext'
import {SelectButton} from 'primeng/selectbutton'
import {StockCountStatus} from '../../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {ScreenSizeService} from '../../../../../utils/services/screen-size.service'

type StockCountStatusFilter = 'ALL' | StockCountStatus

@Component({
  selector: 'esr-stock-count-filter',
  templateUrl: 'stock-count-filter.component.html',
  imports: [AsyncPipe, Checkbox, DatePicker, FormsModule, IconField, InputIcon, InputText, Message, Select, SelectButton]
})
export class StockCountFilterComponent {
  private readonly screenSizeService = inject(ScreenSizeService)

  readonly search = input('')
  readonly statuses = input<StockCountStatus[]>([])
  readonly fromDate = input<string | null>(null)
  readonly toDate = input<string | null>(null)
  readonly searchChange = output<string>()
  readonly statusesChange = output<StockCountStatus[]>()
  readonly fromDateChange = output<string | null>()
  readonly toDateChange = output<string | null>()
  readonly isMobileNavigation$ = this.screenSizeService.isMobileNavigation$
  readonly isTabletOrSmaller$ = this.screenSizeService.isTabletOrSmaller$
  readonly fromDateValue = computed(() => this.parseDate(this.fromDate()))
  readonly toDateValue = computed(() => this.parseDate(this.toDate()))
  readonly dateRangeInvalid = computed(() => !!this.fromDate() && !!this.toDate() && this.fromDate()! > this.toDate()!)

  readonly statusOptions: {label: string; value: StockCountStatusFilter}[] = [
    {label: 'All', value: 'ALL'},
    ...Object.values(StockCountStatus).map(value => ({
      label: value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase()),
      value
    }))
  ]
  readonly lifecycleStatusOptions = computed(() =>
    this.statusOptions.filter((option): option is {label: string; value: StockCountStatus} => option.value !== 'ALL')
  )

  readonly mobileStatuses = computed<StockCountStatusFilter[]>(() => {
    const selectedStatuses = this.statuses()
    return selectedStatuses.length === 0 ? ['ALL'] : selectedStatuses
  })
  readonly mobileStatus = computed<StockCountStatusFilter>(() => this.statuses().length === 1 ? this.statuses()[0] : 'ALL')

  onSearch(event: Event): void {
    this.searchChange.emit((event.target as HTMLInputElement).value)
  }

  onFromDateChange(value: Date | null): void {
    this.fromDateChange.emit(this.formatDate(value))
  }

  onToDateChange(value: Date | null): void {
    this.toDateChange.emit(this.formatDate(value))
  }

  onMobileStatusChange(selection: StockCountStatusFilter[]): void {
    const statuses = selection.filter((value): value is StockCountStatus => value !== 'ALL')
    if (!selection.includes('ALL')) {
      this.statusesChange.emit(statuses)
    } else if (selection.length === 1 || this.statuses().length > 0) {
      this.statusesChange.emit([])
    } else {
      this.statusesChange.emit(statuses)
    }
  }

  onTabletStatusChange(status: StockCountStatusFilter): void {
    this.statusesChange.emit(status === 'ALL' ? [] : [status])
  }

  isStatusSelected(status: StockCountStatus): boolean {
    return this.statuses().length === 0 || this.statuses().includes(status)
  }

  onDesktopStatusChange(status: StockCountStatus, selected: boolean): void {
    const selectedStatuses = this.statuses().length === 0
      ? [...Object.values(StockCountStatus)]
      : [...this.statuses()]
    const nextStatuses = selected
      ? [...new Set([...selectedStatuses, status])]
      : selectedStatuses.filter(value => value !== status)
    this.statusesChange.emit(nextStatuses.length === Object.values(StockCountStatus).length ? [] : nextStatuses)
  }

  private parseDate(value: string | null): Date | null {
    return value ? new Date(`${value}T00:00:00`) : null
  }

  private formatDate(value: Date | null): string | null {
    if (!value || Number.isNaN(value.getTime())) return null
    const year = value.getFullYear()
    const month = String(value.getMonth() + 1).padStart(2, '0')
    const day = String(value.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }
}
