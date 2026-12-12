import {CurrencyPipe} from '@angular/common'
import {Component, computed, inject, Input, output, signal} from '@angular/core'
import {form, FormField, required, schema} from '@angular/forms/signals'
import {DatePicker} from 'primeng/datepicker'
import {Select} from 'primeng/select'
import {
  OrgPricingCard,
  PriceBasis
} from '../../../../../api/organization-level/core/org-pricing/org-pricing.model'
import {OrgPricingService} from '../../../../../api/organization-level/core/org-pricing/org-pricing.service'
import {getTomorrow, toLocaleDateString} from '../../../../../utils/dates'
import {pricingExample} from '../../../../../utils/pricing-example'
import {BaseFormComponent} from '../../../../reusable/base-form.component'
import {FormButtonsComponent} from '../../../../reusable/form-buttons/form-buttons.component'
import {FormFieldComponent} from '../../../../reusable/form-field/form-field.component'

interface OrgPricingFormModel {
  priceBasis: PriceBasis | ''
  startDate: Date | null
}

@Component({
  selector: 'esr-org-pricing-form',
  templateUrl: 'org-pricing-form.component.html',
  imports: [FormButtonsComponent, FormFieldComponent, FormField, Select, DatePicker, CurrencyPipe]
})
export class OrgPricingFormComponent extends BaseFormComponent<OrgPricingService> {

  private readonly orgPricingService = inject(OrgPricingService)
  protected override readonly apiService = this.orgPricingService

  readonly saved = output<void>()

  readonly card = signal<OrgPricingCard | undefined>(undefined)

  @Input({required: true})
  set orgPricingCard(orgPricingCard: OrgPricingCard) {
    this.card.set(orgPricingCard)
  }

  readonly formValue = signal<OrgPricingFormModel>({priceBasis: '', startDate: null})
  readonly pricingForm = form(
    this.formValue,
    schema<OrgPricingFormModel>((path) => {
      required(path.priceBasis)
      required(path.startDate)
    })
  )
  readonly fieldMap = new Map<keyof OrgPricingFormModel, string>([
    ['priceBasis', 'Prices you enter'],
    ['startDate', 'Starts on']
  ])

  readonly basisOptions = [
    {label: 'Include tax', value: 'INCLUDES_TAX'},
    {label: 'Exclude tax', value: 'EXCLUDES_TAX'}
  ]
  readonly startDateMin = getTomorrow()

  readonly before = computed(() => this.card()?.currentPriceBasis ? pricingExample(this.card()!.currentPriceBasis!) : null)
  readonly after = computed(() => {
    const basis = this.formValue().priceBasis
    return basis ? pricingExample(basis) : null
  })
  readonly payerLabel = computed(() => this.card()?.direction === 'INPUT' ? 'You pay' : 'Customer pays')

  resetForm() {
    this.pricingForm().reset({priceBasis: '', startDate: null})
  }

  save() {
    const card = this.card()
    const value = this.formValue()
    if (!card || !value.priceBasis) return
    this.orgPricingService.post(
      {
        module: card.module,
        direction: card.direction,
        priceBasis: value.priceBasis,
        startDate: toLocaleDateString(value.startDate)
      },
      {onSuccess: () => this.saved.emit()}
    )
  }
}
