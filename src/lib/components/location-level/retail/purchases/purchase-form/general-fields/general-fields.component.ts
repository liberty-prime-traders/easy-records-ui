import {CurrencyPipe, NgStyle} from '@angular/common'
import {Component, computed, inject, OnInit} from '@angular/core'
import {FormField} from '@angular/forms/signals'
import {Card} from 'primeng/card'
import {DatePicker} from 'primeng/datepicker'
import {InputText} from 'primeng/inputtext'
import {Select} from 'primeng/select'
import {Tag} from 'primeng/tag'
import {PurchaseDeliveryService} from '../../../../../../api/location-level/retail/delivery/purchase-delivery.service'
import {PurchaseService} from '../../../../../../api/location-level/retail/purchase/purchase.service'
import {PurchaseSessionService} from '../../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {ContactService} from '../../../../../../api/organization-level/core/contact/contact.service'
import {OrgMembershipUserService} from '../../../../../../api/organization-level/core/membership/org-membership-user.service'
import {PrettifyEnumPipe} from '../../../../../../utils/pipes/prettify-enum.pipe'
import {ZonedDatesService} from '../../../../../../utils/services/zoned-dates.service'
import {ErrorSummaryComponent} from '../../../../../reusable/error-summary/error-summary.component'
import {FormFieldComponent} from '../../../../../reusable/form-field/form-field.component'
import {PaymentStatusSeverityPipe} from '../../../../../../api/cross-tier/payment-status-severity.pipe'
import {PurchaseStatusSeverityPipe} from '../../purchase-status-severity.pipe'
import {PurchaseFormContext} from '../form-utils/purchase-form-context'
import {PurchaseGeneralFieldsFormDefinition} from '../form-utils/purchase-general-fields-form.definition'

@Component({
  selector: 'esr-purchase-form-general-fields',
  templateUrl: './general-fields.component.html',
  imports: [
    FormFieldComponent,
    Tag,
    Card,
    ErrorSummaryComponent,
    DatePicker,
    Select,
    FormField,
    PurchaseStatusSeverityPipe,
    PrettifyEnumPipe,
    CurrencyPipe,
    NgStyle,
    InputText,
    PaymentStatusSeverityPipe
  ]
})
export class PurchaseFormGeneralFieldsComponent implements OnInit {
  private readonly purchaseFormContext = inject(PurchaseFormContext)
  private readonly contactService = inject(ContactService)
  private readonly orgMembershipUserService = inject(OrgMembershipUserService)
  private readonly purchaseService = inject(PurchaseService)
  private readonly purchaseDeliveryService = inject(PurchaseDeliveryService)
  private readonly purchaseSessionService = inject(PurchaseSessionService)
  private readonly zonedDatesService = inject(ZonedDatesService)

  readonly labelColumnSize = 3

  readonly purchaseForm = this.purchaseFormContext.purchaseForm
  readonly generalFieldsForm = this.purchaseForm.generalFields
  readonly purchaseFormFields = PurchaseGeneralFieldsFormDefinition.fieldMap
  readonly suppliers = this.contactService.suppliers
  readonly users = this.orgMembershipUserService.selectAll
  readonly isDraftOrNew = this.purchaseFormContext.isDraftOrNew
  readonly isSessionMode = this.purchaseFormContext.isSessionMode

  readonly apiErrors = computed(() => {
    const errors = new Set<string>()
    this.purchaseService.selectFailureMessages().forEach(msg => errors.add(msg))
    this.purchaseDeliveryService.selectFailureMessages().forEach(msg => errors.add(msg))
    if (this.isSessionMode()) {
      this.purchaseSessionService.selectFailureMessages().forEach(msg => errors.add(msg))
      this.purchaseFormContext.saveDraftBlockers().forEach(msg => errors.add(msg))
      this.purchaseFormContext.placeOrderBlockers().forEach(msg => errors.add(msg))
    }
    return Array.from(errors)
  })

  ngOnInit() {
    this.contactService.fetch()
  }

  onSupplierChange(supplierId: string | null | undefined) {
    if (!this.isSessionMode() || !supplierId) return
    const session = this.purchaseFormContext.purchaseSession()
    if (!session.id) {
      this.purchaseFormContext.startSessionWithSupplier(supplierId)
      return
    }
    const currentSupplierId = session.header.supplierId != null ? String(session.header.supplierId) : null
    if (currentSupplierId === supplierId) return
    this.purchaseFormContext.updateSessionHeader({supplierId})
  }

  onDateOrderedChange(date: Date | null | undefined) {
    if (!this.isSessionMode() || !this.isDraftOrNew()) return
    const session = this.purchaseFormContext.purchaseSession()
    if (!session.id) return
    this.purchaseFormContext.updateSessionHeader({
      dateOrdered: date ? this.zonedDatesService.pickedDateAtOrgZone(date) : null
    })
  }

  onOrderedByChange(orderedById: string | null | undefined) {
    if (!this.isSessionMode() || !this.isDraftOrNew()) return
    const session = this.purchaseFormContext.purchaseSession()
    if (!session.id) return
    const nextOrderedById = orderedById || null
    const currentOrderedById = session.header.orderedById ? String(session.header.orderedById) : null
    if (currentOrderedById === nextOrderedById) return
    this.purchaseFormContext.updateSessionHeader({orderedById: nextOrderedById})
  }

  saveNotes() {
    if (this.isSessionMode()) {
      if (!this.isDraftOrNew()) return
      const session = this.purchaseFormContext.purchaseSession()
      if (!session.id) return
      const notes = (this.generalFieldsForm.notes().value() ?? '').trim()
      if (notes === (session.header.notes ?? '')) return
      this.purchaseFormContext.updateSessionHeader({notes: notes || null})
      return
    }
    if (!this.isDraftOrNew()) {
      const payload = this.purchaseFormContext.getSavableFormValue()
      if (payload.id) {
        this.purchaseService.updateNotes(payload.id, payload.notes ?? '')
      }
    }
  }
}
