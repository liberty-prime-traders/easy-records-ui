import {AsyncPipe, CurrencyPipe} from '@angular/common'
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
import {PluralPipe} from '../../../../../utils/pipes/plural.pipe'
import {ScreenSizeService} from '../../../../../utils/services/screen-size.service'
import {SelectItem} from '../../../../../utils/types/select-item.type'
import {StockCountReviewTab} from './stock-count-review-tab.enum'

export interface StockCountReasonSplitDraft {
  stockMovementReasonId: string | null
  storageQuantity: number | null
  userProvidedQuantity: number | null
  unitId: string | null
  storageUnitsPerUserProvidedUnit: number
}

export interface StockCountVarianceDraft {
  splits: StockCountReasonSplitDraft[]
  expanded: boolean
  unitCost: number | null
  unitCostUnitId: string | null
  unitCostStorageUnitsPerUserProvidedUnit: number
}

type StockCountReviewStep = (current: StockCount, next: (updated: StockCount) => void) => void

@Component({
  selector: 'esr-stock-count-review',
  templateUrl: 'stock-count-review.component.html',
  imports: [
    Badge,
    AsyncPipe,
    ButtonDirective,
    PluralPipe,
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
  private readonly screenSizeService = inject(ScreenSizeService)

  readonly count = input.required<StockCount>()
  readonly productMap = input.required<Map<string, LocationProduct>>()
  readonly countUpdated = output<StockCount>()
  readonly sentBack = output<StockCount>()

  readonly StockCountReviewTab = StockCountReviewTab
  readonly StockCountType = StockCountType
  readonly StockCountUncountedDecision = StockCountUncountedDecision
  readonly activeTab = signal<string>(StockCountReviewTab.VARIANCES)
  readonly isTabletOrSmaller$ = this.screenSizeService.isTabletOrSmaller$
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
  readonly lineDecisions = linkedSignal<StockCountLine[], Record<string, StockCountUncountedDecision>>({
    source: this.hasStockLines,
    computation: (lines, previous) => Object.fromEntries(lines.map(line => [
      line.id,
      previous?.value[line.id] ?? line.decision ?? StockCountUncountedDecision.ZERO
    ]))
  })
  readonly drafts = linkedSignal<StockCountLine[], Record<string, StockCountVarianceDraft>>({
    source: this.varianceLines,
    computation: (lines, previous) => Object.fromEntries(lines.map(line => [
      line.id,
      previous?.value[line.id] ?? this.initialDraft(line)
    ]))
  })

  readonly hasStockZeroLines = computed(() => this.hasStockLines()
    .filter(line => this.decisionFor(line) === StockCountUncountedDecision.ZERO))
  readonly treatsHasStockAsZero = computed(() => this.countType() === StockCountType.FULL
    && this.hasStockZeroLines().length > 0)
  readonly postCount = computed(() => this.varianceLines().length
    + (this.countType() === StockCountType.FULL ? this.hasStockZeroLines().length : 0))
  readonly varianceValueChange = computed(() => this.totalValue(this.varianceLines(), line => this.lineValue(line)))
  readonly hasStockValueChange = computed(() => this.totalValue(this.hasStockZeroLines(), line => this.uncountedValue(line)))
  readonly unresolvedLineCount = computed(() => this.varianceLines().filter(line => !this.isResolved(line)).length)
  readonly canApprove = computed(() => this.editable() && this.unresolvedLineCount() === 0)

  ngOnInit(): void {
    this.stockMovementReasonService.fetch()
  }

  productLabel(line: StockCountLine): string {
    const product = this.productFor(line)
    return product?.productName ?? line.locationProductId
  }

  productDetail(line: StockCountLine): string {
    const product = this.productFor(line)
    return product ? `${product.referenceNumber} · ${product.productGroupName}` : ''
  }

  quantityLabel(quantity: number | null, line: StockCountLine): string {
    if (quantity === null) return 'Not counted'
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
    const costResolved = !this.isSurplus(line) || (this.unitCost(line) ?? 0) > 0
    if (this.hasSavedReasons(line)) return costResolved && line.reasons.every(reason => !this.isSurplus(line) || reason.surplusCost !== null)
    return costResolved && this.draftFor(line).splits
      .every(split => split.stockMovementReasonId !== null && split.unitId !== null
        && split.storageUnitsPerUserProvidedUnit > 0 && (split.storageQuantity ?? 0) > 0)
  }

  unitCost(line: StockCountLine): number | null {
    if (!this.isSurplus(line)) return line.fifoUnitCost ?? null
    const draft = this.draftFor(line)
    const savedReason = line.reasons.find(reason => reason.surplusCost !== null)
    return draft.unitCost !== null
      ? draft.unitCost / draft.unitCostStorageUnitsPerUserProvidedUnit
      : (savedReason?.surplusCost !== null && savedReason?.surplusCost !== undefined
        ? savedReason.surplusCost / savedReason.storageUnitsPerUserProvidedUnit
        : null)
      ?? line.fifoUnitCost
      ?? null
  }

  unitCostInput(line: StockCountLine): number | null {
    if (!this.isSurplus(line)) return null
    const draft = this.draftFor(line)
    const savedReason = line.reasons.find(reason => reason.surplusCost !== null)
    return draft.unitCost
      ?? savedReason?.surplusCost
      ?? (line.fifoUnitCost === null || line.fifoUnitCost === undefined
        ? null
        : line.fifoUnitCost * this.unitCostRatio(line))
  }

  unitCostUnitId(line: StockCountLine): string | null {
    if (!this.isSurplus(line)) return null
    const draft = this.draftFor(line)
    return draft.unitCostUnitId
      ?? line.reasons.find(reason => reason.surplusCost !== null)?.unitId
      ?? this.productFor(line)?.baseUnitId
      ?? null
  }

  unitCostOptions(line: StockCountLine): SelectItem<string>[] {
    return this.splitUnitOptions(line)
  }

  updateUnitCostUnit(line: StockCountLine, unitId: string): void {
    const baseUnitId = this.productFor(line)?.baseUnitId
    const ratio = unitId === baseUnitId ? 1 : this.unitConversionGraphService.getTargets(baseUnitId ?? '')?.get(unitId)?.factor
    if (!ratio || ratio < 1 || !Number.isInteger(ratio)) return
    const currentBaseUnitCost = this.unitCost(line)
    this.updateDraft(line, draft => ({
      ...draft,
      unitCostUnitId: unitId,
      unitCostStorageUnitsPerUserProvidedUnit: ratio,
      unitCost: currentBaseUnitCost === null ? null : currentBaseUnitCost * ratio
    }))
  }

  private unitCostRatio(line: StockCountLine): number {
    const draft = this.draftFor(line)
    if (draft.unitCostUnitId) return draft.unitCostStorageUnitsPerUserProvidedUnit
    return line.reasons.find(reason => reason.surplusCost !== null)?.storageUnitsPerUserProvidedUnit ?? 1
  }

  lineValue(line: StockCountLine): number | null {
    if (this.isSurplus(line) && this.hasSavedReasons(line)) {
      if (line.reasons.some(reason => reason.surplusCost === null)) return null
      return line.reasons.reduce((total, reason) => total + reason.userProvidedQuantity * (reason.surplusCost ?? 0), 0)
    }
    if (!this.isSurplus(line) || this.draftFor(line).unitCost === null) return line.fifoValueChange ?? null
    const unitCost = this.unitCost(line)
    return unitCost === null ? null : this.variance(line) * unitCost
  }

  uncountedValue(line: StockCountLine): number | null {
    return line.fifoValueChange ?? null
  }

  decisionFor(line: StockCountLine): StockCountUncountedDecision {
    return this.lineDecisions()[line.id] ?? line.decision ?? StockCountUncountedDecision.ZERO
  }

  updateLineDecision(line: StockCountLine, decision: StockCountUncountedDecision): void {
    this.lineDecisions.update(decisions => ({...decisions, [line.id]: decision}))
  }

  updateSingleReason(line: StockCountLine, stockMovementReasonId: string | null): void {
    this.updateDraft(line, draft => ({
      ...draft,
      splits: [{...this.initialSplit(line), stockMovementReasonId, storageQuantity: this.absoluteVariance(line), userProvidedQuantity: this.absoluteVariance(line)}]
    }))
  }

  updateSplit(line: StockCountLine, splitIndex: number, changes: Partial<StockCountReasonSplitDraft>): void {
    this.updateDraft(line, draft => ({
      ...draft,
      splits: draft.splits.map((split, index) => index === splitIndex ? {...split, ...changes} : split)
    }))
  }

  splitUnitOptions(line: StockCountLine): SelectItem<string>[] {
    const baseUnitId = this.productFor(line)?.baseUnitId
    if (!baseUnitId) return []
    const baseLabel = this.unitConversionGraphService.getUnitLabel(baseUnitId, UnitPluralDerivation.SINGULAR)
    const targets = this.unitConversionGraphService.getTargets(baseUnitId)
    return [
      {label: baseLabel === '_' ? 'Base unit' : baseLabel, value: baseUnitId},
      ...Array.from(targets?.values() ?? [])
        .filter(target => target.id !== baseUnitId)
        .map(target => ({label: target.name, value: target.id}))
    ]
  }

  splitUnitId(line: StockCountLine, split: StockCountReasonSplitDraft): string | null {
    const options = this.splitUnitOptions(line)
    const matchingOption = options.find(option => String(option.value) === String(split.unitId))
    return matchingOption
      ? String(matchingOption.value)
      : options[0]?.value === undefined || options[0]?.value === null
        ? null
        : String(options[0].value)
  }

  updateSplitUnit(line: StockCountLine, splitIndex: number, unitId: string): void {
    const baseUnitId = this.productFor(line)?.baseUnitId
    const ratio = unitId === baseUnitId ? 1 : this.unitConversionGraphService.getTargets(baseUnitId ?? '')?.get(unitId)?.factor
    if (!ratio || ratio < 1 || !Number.isInteger(ratio)) return
    const split = this.draftFor(line).splits[splitIndex]
    this.updateSplit(line, splitIndex, {
      unitId,
      storageUnitsPerUserProvidedUnit: ratio,
      userProvidedQuantity: split.storageQuantity === null ? null : split.storageQuantity / ratio
    })
  }

  updateSplitQuantity(line: StockCountLine, splitIndex: number, quantity: number | null): void {
    const split = this.draftFor(line).splits[splitIndex]
    const storageQuantity = quantity === null ? null : Math.round(quantity * split.storageUnitsPerUserProvidedUnit * 10000) / 10000
    this.updateSplit(line, splitIndex, {userProvidedQuantity: quantity, storageQuantity})
  }

  expandSplits(line: StockCountLine): void {
    this.updateDraft(line, draft => ({
      ...draft,
      expanded: true,
      splits: draft.splits.length > 1
        ? draft.splits
        : [...draft.splits, this.initialSplit(line, null)]
    }))
  }

  collapseSplits(line: StockCountLine): void {
    this.updateDraft(line, draft => {
      const hasSelectedReason = draft.splits.some(split => split.stockMovementReasonId !== null)
      if (draft.splits.length > 1 && !hasSelectedReason) {
        const split = draft.splits[0]
        const storageQuantity = this.absoluteVariance(line)
        return {
          ...draft,
          expanded: false,
          splits: [{
            ...split,
            storageQuantity,
            userProvidedQuantity: storageQuantity / split.storageUnitsPerUserProvidedUnit
          }]
        }
      }
      return {...draft, expanded: false}
    })
  }

  addSplit(line: StockCountLine): void {
    this.updateDraft(line, draft => ({
      ...draft,
      expanded: true,
      splits: [...draft.splits, this.initialSplit(line, null)]
    }))
  }

  removeSplit(line: StockCountLine, splitIndex: number): void {
    this.updateDraft(line, draft => {
      const splits = draft.splits.filter((_, index) => index !== splitIndex)
      return splits.length === 1
        ? {...draft, expanded: false, splits: [{
          ...splits[0],
          storageQuantity: this.absoluteVariance(line),
          userProvidedQuantity: this.absoluteVariance(line) / splits[0].storageUnitsPerUserProvidedUnit
        }]}
        : {...draft, splits}
    })
  }

  removeSavedReasons(line: StockCountLine): void {
    if (!this.editable() || !this.hasSavedReasons(line)) return
    this.submitting.set(true)
    const steps: StockCountReviewStep[] = line.reasons.map(reason => (current, next) =>
      this.stockCountService.deleteReasonSplit(String(current.id), line.id, reason.id, {
        onSuccess: next,
        onFail: () => this.submitting.set(false)
      })
    )
    this.runSteps(steps, this.count())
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
        .map(reason => (current, next) => this.saveSurplusCost(
          current,
          line.id,
          reason.id,
          String(reason.unitId),
          reason.storageUnitsPerUserProvidedUnit,
          (unitCost ?? 0) * reason.storageUnitsPerUserProvidedUnit,
          next
        ))
    }
    return this.draftFor(line).splits.map(split => (current, next) => {
      const knownReasonIds = new Set(this.lineIn(current, line.id)?.reasons.map(reason => reason.id) ?? [])
      this.stockCountService.addReasonSplit(String(current.id), line.id, {
        stockMovementReasonId: split.stockMovementReasonId!,
        userProvidedQuantity: split.userProvidedQuantity!,
        unitId: split.unitId ?? baseUnitId,
        storageUnitsPerUserProvidedUnit: split.storageUnitsPerUserProvidedUnit,
        storageQuantity: split.storageQuantity!
      }, {
        onSuccess: updated => {
          const createdReason = this.lineIn(updated, line.id)?.reasons.find(reason => !knownReasonIds.has(reason.id))
          if (this.isSurplus(line) && createdReason) {
            this.saveSurplusCost(
              updated,
              line.id,
              createdReason.id,
              String(createdReason.unitId),
              createdReason.storageUnitsPerUserProvidedUnit,
              (unitCost ?? 0) * createdReason.storageUnitsPerUserProvidedUnit,
              next
            )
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
      ...this.hasStockLines().map(line => ({line, decision: this.decisionFor(line)}))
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
    storageUnitsPerUserProvidedUnit: number,
    unitCost: number,
    next: (updated: StockCount) => void
  ): void {
    this.stockCountService.saveSurplusCost(String(current.id), lineId, reasonId, {
      unitCost,
      unitId,
      storageUnitsPerUserProvidedUnit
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
      splits: [this.initialSplit(line)],
      expanded: false,
      unitCost: null,
      unitCostUnitId: this.productFor(line)?.baseUnitId ?? null,
      unitCostStorageUnitsPerUserProvidedUnit: 1
    }
  }

  private initialSplit(line: StockCountLine, storageQuantity: number | null = this.absoluteVariance(line)): StockCountReasonSplitDraft {
    return {
      stockMovementReasonId: null,
      storageQuantity,
      userProvidedQuantity: storageQuantity,
      unitId: this.productFor(line)?.baseUnitId ?? null,
      storageUnitsPerUserProvidedUnit: 1
    }
  }

  private updateDraft(line: StockCountLine, update: (draft: StockCountVarianceDraft) => StockCountVarianceDraft): void {
    this.drafts.update(drafts => ({...drafts, [line.id]: update(this.draftFor(line))}))
  }

  private totalValue(lines: StockCountLine[], value: (line: StockCountLine) => number | null): number | null {
    let total = 0
    for (const line of lines) {
      const lineValue = value(line)
      if (lineValue === null) return null
      total += lineValue
    }
    return total
  }
}
