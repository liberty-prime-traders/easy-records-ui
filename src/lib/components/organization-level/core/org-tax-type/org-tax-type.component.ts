import {Component, computed, inject, signal} from '@angular/core'
import {ButtonDirective} from 'primeng/button'
import {TableModule} from 'primeng/table'
import {OrgTaxTypeService} from '../../../../api/organization-level/core/org-tax-type/org-tax-type.service'
import {NullSafePipe} from '../../../../utils/pipes/null-safe.pipe'
import {PrettifyEnumPipe} from '../../../../utils/pipes/prettify-enum.pipe'
import {EmptyRowComponent} from '../../../reusable/empty-row/empty-row.component'
import {GridFilterComponent} from '../../../reusable/grid-filter/grid-filter.component'
import {GridWithAddButtonComponent} from '../../../reusable/grid-with-add-button.component'
import {NewFormCancelButtonComponent} from '../../../reusable/new-form-cancel-button.component'
import {OrgTaxTypeSingleAddFormComponent} from './org-tax-type-add-form/org-tax-type-single-add-form.component'
import {OrgTaxTypeEditFormComponent} from './org-tax-type-edit-form/org-tax-type-edit-form.component'
import {OrgTaxTypeDefaultCategoryComponent} from './org-tax-type-default-category/org-tax-type-default-category.component'

@Component({
  selector: 'esr-org-tax-type',
  templateUrl: 'org-tax-type.component.html',
  imports: [
    TableModule,
    NullSafePipe,
    ButtonDirective,
    OrgTaxTypeSingleAddFormComponent,
    OrgTaxTypeEditFormComponent,
    OrgTaxTypeDefaultCategoryComponent,
    GridFilterComponent,
    EmptyRowComponent,
    NewFormCancelButtonComponent,
    PrettifyEnumPipe
  ]
})
export class OrgTaxTypeComponent extends GridWithAddButtonComponent<OrgTaxTypeService> {
  private readonly orgJurisdictionTaxTypeService = inject(OrgTaxTypeService)
  readonly apiService = this.orgJurisdictionTaxTypeService

  readonly entities = this.orgJurisdictionTaxTypeService.selectAll
  private readonly editingId = signal<string | null>(null)
  readonly editingEntity = computed(() => this.entities().find(entity => entity.id === this.editingId()) ?? null)

  startEditing(entityId: string) {
    this.editingId.set(entityId)
  }

  stopEditing() {
    this.editingId.set(null)
  }
}
