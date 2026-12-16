import {CurrencyPipe} from '@angular/common'
import {Component, computed, inject, input, linkedSignal, OnInit, output, signal} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {Badge} from 'primeng/badge'
import {ButtonDirective} from 'primeng/button'
import {InputNumber} from 'primeng/inputnumber'
import {Message} from 'primeng/message'
import {RadioButton} from 'primeng/radiobutton'
import {Select} from 'primeng/select'
import {SelectButton} from 'primeng/selectbutton'
import {TableModule} from 'primeng/table'
import {Tab, TabList, Tabs} from 'primeng/tabs'
import {LocationProduct} from '../../../../../api/location-level/retail/location-product/location-product.model'
import {StockCountStatus} from '../../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {StockCountType} from '../../../../../api/location-level/retail/stock-count/stock-count-type.enum'
import {StockCountUncountedDecision} from '../../../../../api/location-level/retail/stock-count/stock-count-uncounted-decision.enum'
import {StockCount, StockCountLine} from '../../../../../api/location-level/retail/stock-count/stock-count.model'
import {StockCountService} from '../../../../../api/location-level/retail/stock-count/stock-count.service'
import {MovementType} from '../../../../../api/organization-level/retail/stock-movement-reason/movement-type.enum'
import {StockMovementReasonService} from '../../../../../api/organization-level/retail/stock-movement-reason/stock-movement-reason.service'
import {UnitConversionGraphService} from '../../../../../api/organization-level/retail/unit-conversion/unit-conversion-graph.service'
import {UnitPluralDerivation} from '../../../../../api/organization-level/retail/unit-conversion/unit-plural-derivation.enum'
import {ProductLabelPipe} from '../../../../../utils/pipes/product-label.pipe'
import {SelectItem} from '../../../../../utils/types/select-item.type'
import {StockCountReviewTab} from './stock-count-review-tab.enum'

export interface StockCountReasonSplitDraft {
  stockMovementReasonId: string | null
  storageQuantity: number | null
}

export interface StockCountVarianceDraft {
  splits: StockCountReasonSplitDraft[]
  expanded: boolean
  unitCost: number | null
}

type StockCountReviewStep = (current: StockCount, next: (updated: StockCount) => void) => void

@Component({
  selector: 'esr-stock-count-review',
  templateUrl: 'stock-count-review.component.html',
  imports: [
    Badge,
    ButtonDirective,
    CurrencyPipe,
    FormsModule,
    InputNumber,
    Message,
    RadioButton,
    Select,
    SelectButton,
    Tab,
    TabList,
    Tabs,
    TableModule
  ]
})
export class StockCountReviewComponent implements OnInit {
  private readonly stockCountService = inject(StockCountService)
  private readonly stockMovementReasonService = inject(StockMovementReasonService)
  private readonly unitConversionGraphService = inject(UnitConversionGraphService)

  readonly count = input.required<StockCount>()
  readonly productMap = input.required<Map<string, LocationProduct>>()
  readonly countUpdated = output<StockCount>()
  readonly sentBack = output<StockCount>()

  readonly StockCountReviewTab = StockCountReviewTab
  readonly StockCountType = StockCountType
  readonly activeTab = signal<string>(StockCountReviewTab.VARIANCES)
  readonly submitting = signal(false)
  readonly hasStockDecisionOptions: SelectItem<StockCountUncountedDecision>[] = [
    {label: 'Treat as zero', value: StockCountUncountedDecision.ZERO},
    {label: 'Ignore', value: StockCountUncountedDecision.IGNORE}
  ]

  readonly editable = computed(() => this.count().status === StockCountStatus.REVIEW && !this.submitting())
  readonly varianceLines = computed(() => this.count().lines.filter(line => this.variance(line) !== 0))
  readonly zeroStockLines = computed(() => this.count().lines
    .filter(line => line.storageCountedQuantity === null && (line.expectedStorageQuantity ?? 0) <= 0))
  readonly hasStockLines = computed(() => this.count().lines
    .filter(line => line.storageCountedQuantity === null && (line.expectedStorageQuantity ?? 0) > 0))

  readonly countType = linkedSignal(() => this.count().countType ?? StockCountType.FULL)
  readonly hasStockDecision = linkedSignal(() => {
    const decisions = new Set(this.hasStockLines().map(line => line.decision))
    return decisions.size === 1 && decisions.has(StockCountUncountedDecision.IGNORE)
      ? StockCountUncountedDecision.IGNORE
      : StockCountUncountedDecision.ZERO
  })
  readonly drafts = linkedSignal<StockCountLine[], Record<string, StockCountVarianceDraft>>({
    source: this.varianceLines,
    computation: (lines, previous) => Object.fromEntries(lines.map(line => [
      line.id,
      previous?.value[line.id] ?? this.initialDraft(line)
    ]))
  })

  readonly treatsHasStockAsZero = computed(() => this.countType() === StockCountType.FULL
    && this.hasStockDecision() === StockCountUncountedDecision.ZERO)
  readonly postCount = computed(() => this.varianceLines().length
    + (this.treatsHasStockAsZero() ? this.hasStockLines().length : 0))
  readonly varianceValueChange = computed(() => this.varianceLines()
    .reduce((total, line) => total + this.lineValue(line), 0))
  readonly hasStockValueChange = computed(() => this.hasStockLines()
    .reduce((total, line) => total + this.uncountedValue(line), 0))
  readonly unresolvedLineCount = computed(() => this.varianceLines().filter(line => !this.isResolved(line)).length)
  readonly canApprove = computed(() => this.editable() && this.unresolvedLineCount() === 0)

  ngOnInit(): void {
    this.stockMovementReasonService.fetch()
  }

  productLabel(line: StockCountLine): string {
    const product = this.productFor(line)
    return product ? ProductLabelPipe.prototype.transform(product) : line.locationProductId
  }

  quantityLabel(quantity: number, line: StockCountLine): string {
    const baseUnitId = this.productFor(line)?.baseUnitId
    if (!baseUnitId) return String(quantity)
    const derivation = Math.abs(quantity) === 1 ? UnitPluralDerivation.SINGULAR : UnitPluralDerivation.PLURAL
    const unitLabel = this.unitConversionGraphService.getUnitLabel(baseUnitId, derivation)
    return unitLabel === '_' ? String(quantity) : `${quantity} ${unitLabel}`
  }

  signedQuantityLabel(quantity: number, line: StockCountLine): string {
    return `${quantity > 0 ? '+' : ''}${this.quantityLabel(quantity, line)}`
  }

  variance(line: StockCountLine): number {
    return line.storageCountedQuantity === null
      ? 0
      : line.storageCountedQuantity - (line.expectedStorageQuantity ?? 0)
  }

  absoluteVariance(line: StockCountLine): number {
    return Math.abs(this.variance(line))
  }

  isSurplus(line: StockCountLine): boolean {
    return this.variance(line) > 0
  }

  canEditUnitCost(line: StockCountLine): boolean {
    return !this.hasSavedReasons(line) || line.reasons.some(reason => reason.surplusCost === null)
  }

  reasonOptions(line: StockCountLine): SelectItem<string>[] {
    const movementType = this.isSurplus(line)
      ? MovementType.STOCK_ADJUSTMENT_INCREASE
      : MovementType.STOCK_ADJUSTMENT_DECREASE
    return this.stockMovementReasonService.selectAll()
      .filter(reason => reason.movementTypes.includes(movementType))
      .map(reason => ({label: reason.name, value: String(reason.id)}))
  }

  reasonName(stockMovementReasonId: string): string {
    return this.stockMovementReasonService.selectAll()
      .find(reason => String(reason.id) === String(stockMovementReasonId))?.name ?? 'Reason'
  }

  draftFor(line: StockCountLine): StockCountVarianceDraft {
    return this.drafts()[line.id] ?? this.initialDraft(line)
  }

  hasSavedReasons(line: StockCountLine): boolean {
    return line.reasons.length > 0
  }

  splitTotal(line: StockCountLine): number {
    return this.hasSavedReasons(line)
      ? line.reasons.reduce((total, reason) => total + reason.storageQuantity, 0)
      : this.draftFor(line).splits.reduce((total, split) => total + (split.storageQuantity ?? 0), 0)
  }

  addsUp(line: StockCountLine): boolean {
    return this.splitTotal(line) === this.absoluteVariance(line)
  }

  isResolved(line: StockCountLine): boolean {
    if (!this.addsUp(line)) return false
    const costResolved = !this.isSurplus(line) || this.unitCost(line) > 0
    if (this.hasSavedReasons(line)) return costResolved
    return costResolved && this.draftFor(line).splits
      .every(split => split.stockMovementReasonId !== null && (split.storageQuantity ?? 0) > 0)
  }

  unitCost(line: StockCountLine): number {
    if (!this.isSurplus(line)) return this.productFor(line)?.lastPurchasePrice ?? 0
    return this.draftFor(line).unitCost
      ?? line.reasons.find(reason => reason.surplusCost !== null)?.surplusCost
      ?? this.productFor(line)?.lastPurchasePrice
      ?? 0
  }

  lineValue(line: StockCountLine): number {
    return this.variance(line) * this.unitCost(line)
  }

  uncountedValue(line: StockCountLine): number {
    return -(line.expectedStorageQuantity ?? 0) * (this.productFor(line)?.lastPurchasePrice ?? 0)
  }

  updateSingleReason(line: StockCountLine, stockMovementReasonId: string | null): void {
    this.updateDraft(line, draft => ({
      ...draft,
      splits: [{stockMovementReasonId, storageQuantity: this.absoluteVariance(line)}]
    }))
  }

  updateSplit(line: StockCountLine, splitIndex: number, changes: Partial<StockCountReasonSplitDraft>): void {
    this.updateDraft(line, draft => ({
      ...draft,
      splits: draft.splits.map((split, index) => index === splitIndex ? {...split, ...changes} : split)
    }))
  }

  expandSplits(line: StockCountLine): void {
    this.updateDraft(line, draft => ({
      ...draft,
      expanded: true,
      splits: draft.splits.length > 1
        ? draft.splits
        : [...draft.splits, {stockMovementReasonId: null, storageQuantity: null}]
    }))
  }

  collapseSplits(line: StockCountLine): void {
    this.updateDraft(line, draft => ({...draft, expanded: false}))
  }

  addSplit(line: StockCountLine): void {
    this.updateDraft(line, draft => ({
      ...draft,
      splits: [...draft.splits, {stockMovementReasonId: null, storageQuantity: null}]
    }))
  }

  removeSplit(line: StockCountLine, splitIndex: number): void {
    this.updateDraft(line, draft => {
      const splits = draft.splits.filter((_, index) => index !== splitIndex)
      return splits.length === 1
        ? {...draft, expanded: false, splits: [{...splits[0], storageQuantity: this.absoluteVariance(line)}]}
        : {...draft, splits}
    })
  }

  updateUnitCost(line: StockCountLine, unitCost: number | null): void {
    this.updateDraft(line, draft => ({...draft, unitCost}))
  }

  onTabChange(value: string | number | undefined): void {
    if (typeof value === 'string') this.activeTab.set(value)
  }

  sendBack(): void {
    if (!this.editable()) return
    this.submitting.set(true)
    this.stockCountService.sendBack(String(this.count().id), {
      onSuccess: updated => {
        this.submitting.set(false)
        this.sentBack.emit(updated)
      },
      onFail: () => this.submitting.set(false)
    })
  }

  approveAndPost(): void {
    if (!this.canApprove()) return
    this.submitting.set(true)
    const countType = this.countType()
    const steps: StockCountReviewStep[] = [
      ...this.varianceLines().flatMap(line => this.reasonSteps(line)),
      ...(countType === StockCountType.FULL ? this.decisionSteps() : []),
      (current, next) => this.stockCountService.approve(String(current.id), {countType}, {
        onSuccess: next,
        onFail: () => this.submitting.set(false)
      })
    ]
    this.runSteps(steps, this.count())
  }

  private reasonSteps(line: StockCountLine): StockCountReviewStep[] {
    const baseUnitId = this.productFor(line)?.baseUnitId
    if (!baseUnitId) return []
    const unitCost = this.unitCost(line)
    if (this.hasSavedReasons(line)) {
      if (!this.isSurplus(line)) return []
      return line.reasons
        .filter(reason => reason.surplusCost === null)
        .map(reason => (current, next) => this.saveSurplusCost(current, line.id, reason.id, baseUnitId, unitCost, next))
    }
    return this.draftFor(line).splits.map(split => (current, next) => {
      const knownReasonIds = new Set(this.lineIn(current, line.id)?.reasons.map(reason => reason.id) ?? [])
      this.stockCountService.addReasonSplit(String(current.id), line.id, {
        stockMovementReasonId: split.stockMovementReasonId!,
        userProvidedQuantity: split.storageQuantity!,
        unitId: baseUnitId,
        storageUnitsPerUserProvidedUnit: 1,
        storageQuantity: split.storageQuantity!
      }, {
        onSuccess: updated => {
          const createdReason = this.lineIn(updated, line.id)?.reasons.find(reason => !knownReasonIds.has(reason.id))
          if (this.isSurplus(line) && createdReason) {
            this.saveSurplusCost(updated, line.id, createdReason.id, baseUnitId, unitCost, next)
          } else {
            next(updated)
          }
        },
        onFail: () => this.submitting.set(false)
      })
    })
  }

  private decisionSteps(): StockCountReviewStep[] {
    const decisions = [
      ...this.zeroStockLines().map(line => ({line, decision: StockCountUncountedDecision.ZERO})),
      ...this.hasStockLines().map(line => ({line, decision: this.hasStockDecision()}))
    ]
    return decisions
      .filter(({line, decision}) => line.decision !== decision)
      .map(({line, decision}) => (current, next) => this.stockCountService.decideLine(String(current.id), line.id, {decision}, {
        onSuccess: next,
        onFail: () => this.submitting.set(false)
      }))
  }

  private saveSurplusCost(
    current: StockCount,
    lineId: string,
    reasonId: string,
    unitId: string,
    unitCost: number,
    next: (updated: StockCount) => void
  ): void {
    this.stockCountService.saveSurplusCost(String(current.id), lineId, reasonId, {
      unitCost,
      unitId,
      storageUnitsPerUserProvidedUnit: 1
    }, {
      onSuccess: next,
      onFail: () => this.submitting.set(false)
    })
  }

  private runSteps(steps: StockCountReviewStep[], current: StockCount): void {
    const [step, ...remainingSteps] = steps
    if (!step) {
      this.submitting.set(false)
      return
    }
    step(current, updated => {
      this.countUpdated.emit(updated)
      this.runSteps(remainingSteps, updated)
    })
  }

  private lineIn(count: StockCount, lineId: string): StockCountLine | undefined {
    return count.lines.find(line => line.id === lineId)
  }

  private productFor(line: StockCountLine): LocationProduct | undefined {
    return this.productMap().get(String(line.locationProductId))
  }

  private initialDraft(line: StockCountLine): StockCountVarianceDraft {
    return {
      splits: [{stockMovementReasonId: null, storageQuantity: this.absoluteVariance(line)}],
      expanded: false,
      unitCost: null
    }
  }

  private updateDraft(line: StockCountLine, update: (draft: StockCountVarianceDraft) => StockCountVarianceDraft): void {
    this.drafts.update(drafts => ({...drafts, [line.id]: update(this.draftFor(line))}))
  }
}
