import {DatePipe} from '@angular/common'
import {Component, inject, OnInit, signal} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {Card} from 'primeng/card'
import {TableModule} from 'primeng/table'
import {Tag} from 'primeng/tag'
import {
  OrgPricingCard,
  PriceBasis
} from '../../../../api/organization-level/core/org-pricing/org-pricing.model'
import {OrgPricingService} from '../../../../api/organization-level/core/org-pricing/org-pricing.service'
import {PrettifyEnumPipe} from '../../../../utils/pipes/prettify-enum.pipe'
import {EXAMPLE_PRICE, EXAMPLE_TAX_RATE_PERCENT, pricingExample} from '../../../../utils/pricing-example'
import {OrgPricingFormComponent} from './org-pricing-form/org-pricing-form.component'

@Component({
  selector: 'esr-org-pricing',
  templateUrl: 'org-pricing.component.html',
  imports: [Card, ButtonDirective, TableModule, Tag, DatePipe, PrettifyEnumPipe, OrgPricingFormComponent]
})
export class OrgPricingComponent implements OnInit {

  private readonly orgPricingService = inject(OrgPricingService)

  readonly cards = this.orgPricingService.selectAll
  readonly editingCardId = signal<string | null>(null)
  readonly exampleRate = EXAMPLE_TAX_RATE_PERCENT

  ngOnInit() {
    this.orgPricingService.fetch()
  }

  basisLabel(priceBasis: PriceBasis | null): string {
    return priceBasis === 'INCLUDES_TAX' ? 'Include tax' : priceBasis === 'EXCLUDES_TAX' ? 'Exclude tax' : '–'
  }

  chip(card: OrgPricingCard): string {
    if (!card.currentPriceBasis || !card.currentSince) return 'Default: no price basis set'
    const verb = card.currentPriceBasis === 'INCLUDES_TAX' ? 'include' : 'exclude'
    return `Default: prices ${verb} tax since `
  }

  example(card: OrgPricingCard): string {
    const basis = card.currentPriceBasis ?? 'INCLUDES_TAX'
    const {tax, total} = pricingExample(basis, basis === 'INCLUDES_TAX' ? EXAMPLE_PRICE : 1000)
    return basis === 'INCLUDES_TAX'
      ? `A price of ${EXAMPLE_PRICE} already holds ${tax} of ${this.exampleRate}% VAT.`
      : `A price of 1000 gets ${tax} of ${this.exampleRate}% VAT added, ${total} in all.`
  }

  toggle(card: OrgPricingCard) {
    this.editingCardId.update(current => current === card.id ? null : card.id as string)
  }
}
