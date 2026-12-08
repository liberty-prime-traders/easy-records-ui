import {computed, effect, inject, Injectable, signal, untracked} from '@angular/core'
import {apply, form} from '@angular/forms/signals'
import {PurchaseStatus} from '../../../../../../api/location-level/retail/purchase/purchase-status.enum'
import {Purchase} from '../../../../../../api/location-level/retail/purchase/purchase.model'
import {ZonedDatesService} from '../../../../../../utils/services/zoned-dates.service'
import {PurchaseFormDefinition} from './purchase-form.definition'
import {PurchaseGeneralFieldsFormDefinition} from './purchase-general-fields-form.definition'

@Injectable()
export class PurchaseFormContext {

  private readonly zonedDatesService = inject(ZonedDatesService)

  private readonly originalPurchase = signal<Purchase | null>(null)
  readonly formIsVisible = signal(false)

  private readonly purchaseFormValue = signal(PurchaseFormDefinition.createDefaultPurchaseFormModel())

  readonly purchaseForm = form(this.purchaseFormValue, s => {
    apply(s.generalFields, PurchaseGeneralFieldsFormDefinition.purchaseGeneralFieldsFormSchema)
  })

  readonly purchaseLinesArray = computed(() => this.purchaseForm.purchaseLines().value())
  readonly purchaseStatus = computed(() => this.originalPurchase()?.purchaseStatus)
  readonly purchaseId = computed(() => this.originalPurchase()?.id)
  readonly purchaseReference = computed(() => this.originalPurchase()?.referenceNumber ?? '')
  readonly supplierId = computed(() => this.originalPurchase()?.supplierId ?? null)
  readonly deliveries = computed(() => this.originalPurchase()?.deliveries ?? [])

  readonly keysForLinesBeingEdited = signal<Record<string, boolean>>({})
  readonly isEditingLines = computed(() => Object.keys(this.keysForLinesBeingEdited()).length > 0)
  private readonly removedLineIds = signal<string[]>([])

  readonly isDraftOrNew = computed(() => {
    const purchaseStatus = this.purchaseStatus()
    return !purchaseStatus || purchaseStatus === PurchaseStatus.DRAFT
  })

  readonly isOrderedOrPartiallyDelivered = computed(() => {
    const purchaseStatus = this.purchaseStatus()
    return purchaseStatus === PurchaseStatus.ORDERED || purchaseStatus === PurchaseStatus.PARTIALLY_DELIVERED
  })

  private readonly totalEffect = effect(() => {
    const lines = this.purchaseForm.purchaseLines().value()

    untracked(() => {
      const total = lines.reduce((sum, l) => sum + l.lineTotal, 0)
      this.purchaseForm.generalFields.orderedTotal().value.set(total)
    })
  })

  initializeForm(purchase: Purchase | null) {
    if (purchase) {
      this.formIsVisible.set(true)
      this.originalPurchase.set(purchase)
      this.purchaseForm().reset(PurchaseFormDefinition.convertToFormModel(purchase, this.zonedDatesService))
      this.clearLineChangesOutsideTheForm()
    }
  }

  startNewPurchase() {
    this.formIsVisible.set(true)
    this.originalPurchase.set(null)
    this.purchaseForm().reset(PurchaseFormDefinition.createDefaultPurchaseFormModel())
    this.clearLineChangesOutsideTheForm()
  }

  hideForm() {
    this.formIsVisible.set(false)
  }

  resetForm() {
    this.purchaseForm().reset(PurchaseFormDefinition.convertToFormModel(this.originalPurchase(), this.zonedDatesService))
    this.clearLineChangesOutsideTheForm()
  }

  getSavableFormValue(): Partial<Purchase> {
    return PurchaseFormDefinition.convertToBackendModel(
      this.purchaseFormValue(), this.removedLineIds(), this.zonedDatesService
    )
  }

  removeLine(referenceNumber: string) {
    const removedLine = this.purchaseLinesArray().find(line => line.referenceNumber === referenceNumber)
    if (!removedLine) {
      return
    }
    if (removedLine.id) {
      this.removedLineIds.update(lineIds => [...lineIds, removedLine.id])
    }
    this.purchaseForm.purchaseLines().value.update(lines => lines.filter(line => line !== removedLine))
    this.purchaseForm.purchaseLines().markAsDirty()
  }

  private clearLineChangesOutsideTheForm() {
    this.keysForLinesBeingEdited.set({})
    this.removedLineIds.set([])
  }

}
