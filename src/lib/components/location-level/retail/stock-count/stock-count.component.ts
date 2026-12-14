import {DecimalPipe} from '@angular/common'
import {Component, signal} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {StockCountStatus} from '../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {StockCountUncountedDecision} from '../../../../api/location-level/retail/stock-count/stock-count-uncounted-decision.enum'
import {StockCountView} from './stock-count-view.enum'

interface StockCountProduct {
  name: string
  sku: string
  expected: number
  counted: number | null
}

interface StockCountExpense {
  description: string
  payee: string
  amount: number
}

interface StockCountRecord {
  reference: string
  date: string
  status: StockCountStatus
  blind: boolean
  freeze: boolean
  products: StockCountProduct[]
  uncounted: Record<string, StockCountUncountedDecision>
  expenses: StockCountExpense[]
}

const STORAGE_KEY = 'esr.stock-counts.v2'

@Component({
  selector: 'esr-stock-count',
  standalone: true,
  imports: [FormsModule, DecimalPipe],
  templateUrl: './stock-count.component.html',
  styleUrl: './stock-count.component.scss'
})
export class StockCountComponent {
  readonly StockCountView = StockCountView
  readonly StockCountStatus = StockCountStatus
  readonly view = signal<StockCountView>(StockCountView.LIST)
  readonly activeCount = signal<StockCountRecord | null>(null)
  readonly counts = signal<StockCountRecord[]>(this.loadCounts())
  readonly search = signal('')
  readonly statusFilter = signal<'ALL' | StockCountStatus>('ALL')
  readonly countDate = signal(new Date().toISOString().slice(0, 10))
  readonly blind = signal(true)
  readonly freeze = signal(true)

  get filteredCounts(): StockCountRecord[] {
    const search = this.search().trim().toLowerCase()
    return this.counts().filter((count) => {
      const matchesSearch = !search || count.reference.toLowerCase().includes(search)
      const matchesStatus = this.statusFilter() === 'ALL' || count.status === this.statusFilter()
      return matchesSearch && matchesStatus
    })
  }

  startNewCount(): void {
    this.countDate.set(new Date().toISOString().slice(0, 10))
    this.blind.set(true)
    this.freeze.set(true)
    this.view.set(StockCountView.NEW)
  }

  startCounting(): void {
    const count: StockCountRecord = {
      reference: this.nextReference(),
      date: this.countDate(),
      status: StockCountStatus.OPEN,
      blind: this.blind(),
      freeze: this.freeze(),
      products: [
        {name: 'Rice 5kg', sku: 'RICE-005', expected: 24, counted: null},
        {name: 'Cooking oil 2L', sku: 'OIL-002', expected: 18, counted: null},
        {name: 'Sugar 2kg', sku: 'SUGAR-02', expected: 31, counted: null},
        {name: 'Wheat flour 2kg', sku: 'FLOUR-02', expected: 12, counted: null}
      ],
      uncounted: {},
      expenses: []
    }
    this.counts.update((counts) => [count, ...counts])
    this.activeCount.set(count)
    this.persist()
    this.view.set(StockCountView.COUNT)
  }

  openCount(count: StockCountRecord): void {
    this.activeCount.set(count)
    this.view.set(count.status === StockCountStatus.REVIEW || count.status === StockCountStatus.CLOSED ? StockCountView.REVIEW : StockCountView.COUNT)
  }

  saveProgress(): void {
    this.persist()
  }

  closeForReview(): void {
    const count = this.activeCount()
    if (!count || count.products.some((product) => product.counted === null)) return
    count.status = StockCountStatus.REVIEW
    this.persist()
    this.view.set(StockCountView.REVIEW)
  }

  sendBack(): void {
    const count = this.activeCount()
    if (!count) return
    count.status = StockCountStatus.OPEN
    this.persist()
    this.view.set(StockCountView.COUNT)
  }

  approve(): void {
    const count = this.activeCount()
    if (!count) return
    count.status = StockCountStatus.CLOSED
    this.persist()
  }

  addExpense(): void {
    const count = this.activeCount()
    if (!count) return
    count.expenses.push({description: 'Count labour', payee: 'Local payee', amount: 0})
    this.persist()
  }

  backToList(): void {
    this.activeCount.set(null)
    this.view.set(StockCountView.LIST)
  }

  countedProducts(count = this.activeCount()): number {
    return count?.products.filter((product) => product.counted !== null).length ?? 0
  }

  variance(product: StockCountProduct): number {
    return product.counted === null ? 0 : product.counted - product.expected
  }

  hasVariance(count = this.activeCount()): boolean {
    return count?.products.some((product) => this.variance(product) !== 0) ?? false
  }

  private nextReference(): string {
    const nextNumber = this.counts().length + 41
    return `SC${String(nextNumber).padStart(4, '0')}`
  }

  private persist(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.counts()))
  }

  private loadCounts(): StockCountRecord[] {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as StockCountRecord[]
    } catch {
      return []
    }
  }
}
