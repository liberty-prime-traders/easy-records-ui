import {CurrencyPipe, NgStyle} from '@angular/common'
import {Component, computed, inject, OnInit} from '@angular/core'
import {FormField} from '@angular/forms/signals'
import {Card} from 'primeng/card'
import {DatePicker} from 'primeng/datepicker'
import {InputText} from 'primeng/inputtext'
import {Select} from 'primeng/select'
import {Tag} from 'primeng/tag'
import {
  PurchaseSessionService
} from '../../../../../../../api/location-level/retail/purchase_session/purchase-session.service'
import {ContactService} from '../../../../../../../api/organization-level/core/contact/contact.service'
import {
  OrgMembershipUserService
} from '../../../../../../../api/organization-level/core/membership/org-membership-user.service'
import {PrettifyEnumPipe} from '../../../../../../../utils/pipes/prettify-enum.pipe'
import {ZonedDatesService} from '../../../../../../../utils/services/zoned-dates.service'
import {ErrorSummaryComponent} from '../../../../../../reusable/error-summary/error-summary.component'
import {FormFieldComponent} from '../../../../../../reusable/form-field/form-field.component'
import {PurchaseStatusSeverityPipe} from '../../../purchase-status-severity.pipe'
import {PurchaseSessionFormContext} from '../../form-utils/purchase-session-form-context'
import {PurchaseSessionGeneralFieldsFormDefinition} from '../../form-utils/purchase-session-general-fields-form.definition'

@Component({
  selector: 'esr-purchase-session-general-fields',
  templateUrl: './purchase-session-general-fields.component.html',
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
    InputText
  ]
})
export class PurchaseSessionGeneralFieldsComponent implements OnInit {
  private readonly purchaseSessionFormContext = inject(PurchaseSessionFormContext)
  private readonly contactService = inject(ContactService)
  private readonly orgMembershipUserService = inject(OrgMembershipUserService)
  private readonly purchaseSessionService = inject(PurchaseSessionService)
  private readonly zonedDatesService = inject(ZonedDatesService)

  readonly labelColumnSize = 3

  readonly purchaseForm = this.purchaseSessionFormContext.purchaseForm
  readonly generalFieldsForm = this.purchaseForm.generalFields
  readonly purchaseFormFields = PurchaseSessionGeneralFieldsFormDefinition.fieldMap
  readonly suppliers = this.contactService.suppliers
  readonly users = this.orgMembershipUserService.selectAll
  readonly canChangeSupplier = this.purchaseSessionFormContext.canChangeSupplier

  readonly apiErrors = computed(() => Array.from(new Set(this.purchaseSessionService.selectFailureMessages())))
  readonly blockers = computed(() => Array.from(new Set([
    ...this.purchaseSessionFormContext.saveDraftBlockers(),
    ...this.purchaseSessionFormContext.placeOrderBlockers()
  ])))
  readonly showsFeedbackCard = computed(() =>
    this.purchaseForm().invalid() || this.apiErrors().length > 0 || this.blockers().length > 0
  )
  readonly feedbackCardHeader = computed(() =>
    this.purchaseForm().invalid() || this.apiErrors().length > 0 ? 'Errors' : 'Before You Continue'
  )

  ngOnInit() {
    this.contactService.fetch()
  }

  onSupplierChange(supplierId: string | null | undefined) {
    if (!supplierId || !this.canChangeSupplier()) return
    const session = this.purchaseSessionFormContext.purchaseSession()
    if (!session.id) {
      this.purchaseSessionFormContext.startSessionWithSupplier(supplierId)
      return
    }
    const currentSupplierId = session.header.supplierId != null ? String(session.header.supplierId) : null
    if (currentSupplierId === supplierId) return
    this.purchaseSessionFormContext.updateSessionHeader({supplierId})
  }

  onDateOrderedChange(date: Date | null | undefined) {
    const session = this.purchaseSessionFormContext.purchaseSession()
    if (!session.id) return
    this.purchaseSessionFormContext.updateSessionHeader({
      dateOrdered: date ? this.zonedDatesService.pickedDateAtOrgZone(date) : null
    })
  }

  onOrderedByChange(orderedById: string | null | undefined) {
    const session = this.purchaseSessionFormContext.purchaseSession()
    if (!session.id) return
    const nextOrderedById = orderedById || null
    const currentOrderedById = session.header.orderedById ? String(session.header.orderedById) : null
    if (currentOrderedById === nextOrderedById) return
    this.purchaseSessionFormContext.updateSessionHeader({orderedById: nextOrderedById})
  }

  saveNotes() {
    const session = this.purchaseSessionFormContext.purchaseSession()
    if (!session.id) return
    const notes = (this.generalFieldsForm.notes().value() ?? '').trim()
    if (notes === (session.header.notes ?? '')) return
    this.purchaseSessionFormContext.updateSessionHeader({notes: notes || null})
  }
}
