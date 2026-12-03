import {CurrencyPipe} from '@angular/common'
import {Component, computed, inject, input, output, signal} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
import {ButtonDirective} from 'primeng/button'
import {InputNumber} from 'primeng/inputnumber'
import {InputText} from 'primeng/inputtext'
import {Select} from 'primeng/select'
import {LocationProduct} from '../../../../../api/location-level/retail/location-product/location-product.model'
import {
  OpeningStockRevisionPreview
} from '../../../../../api/location-level/retail/opening-stock-revision/opening-stock-revision-preview.model'
import {
  OpeningStockRevisionPreviewService
} from '../../../../../api/location-level/retail/opening-stock-revision/opening-stock-revision-preview.service'
import {
  OpeningStockRevisionService
} from '../../../../../api/location-level/retail/opening-stock-revision/opening-stock-revision.service'
import {
  AlternativeUnitsFinderPipe
} from '../../../../../api/organization-level/retail/unit-conversion/pipes/alternative-units-finder.pipe'
import {
  UnitDescriptionPipe
} from '../../../../../api/organization-level/retail/unit-conversion/pipes/unit-description.pipe'
import {ProductLabelPipe} from '../../../../../utils/pipes/product-label.pipe'
import {BaseFormComponent} from '../../../../reusable/base-form.component'
import {ErrorSummaryComponent} from '../../../../reusable/error-summary/error-summary.component'
import {FormFieldLayout} from '../../../../reusable/form-field/form-field-layout'
import {FormFieldComponent} from '../../../../reusable/form-field/form-field.component'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'
import {RevisionPreviewDialogComponent} from '../../revision-preview/revision-preview-dialog.component'
import {OpeningStockDeclarationService} from '../opening-stock-declaration.service'
import {OpeningStockRevisionFormDefinition} from './opening-stock-revision-form.definition'

@Component({
  selector: 'esr-opening-stock-revision-form',
  templateUrl: 'opening-stock-revision-form.component.html',
  imports: [
    AlternativeUnitsFinderPipe,
    ButtonDirective,
    CurrencyPipe,
    ErrorSummaryComponent,
    FormField,
    FormFieldComponent,
    InputNumber,
    InputText,
    LoadingContainerComponent,
    ProductLabelPipe,
    RevisionPreviewDialogComponent,
    Select,
    UnitDescriptionPipe
  ]
})
export class OpeningStockRevisionFormComponent extends BaseFormComponent<OpeningStockRevisionPreviewService> {

  protected readonly apiService = inject(OpeningStockRevisionPreviewService)
  private readonly openingStockRevisionService = inject(OpeningStockRevisionService)
  private readonly openingStockDeclarationService = inject(OpeningStockDeclarationService)

  readonly product = input.required<LocationProduct>()
  readonly cancelled = output()
  readonly revised = output()

  readonly FormFieldDirection = FormFieldLayout
  readonly OpeningStockRevisionFormDefinition = OpeningStockRevisionFormDefinition

  readonly openingStockRevisionFormValue = signal<OpeningStockRevisionFormDefinition.OpeningStockRevisionFormModel>(
    {quantity: null, unitId: '', unitCost: null, costUnitId: '', reason: ''}
  )

  readonly openingStockRevisionForm = form(
    this.openingStockRevisionFormValue,
    OpeningStockRevisionFormDefinition.openingStockRevisionFormSchema
  )

  readonly isSaving = this.openingStockRevisionService.selectLoading
  readonly isLoading = computed(() => this.apiService.selectLoading() || this.isSaving())
  readonly saveFailureMessages = computed(() => this.openingStockRevisionService.selectFailureMessages())
  readonly preview = signal<OpeningStockRevisionPreview | undefined>(undefined)
  readonly previewVisible = signal(false)
  readonly previewHeaderText = computed(() =>
    `Revising Opening Stock - ${ProductLabelPipe.prototype.transform(this.product())}`
  )
  readonly canPreview = computed(() => this.openingStockRevisionForm().valid() && !this.isLoading())

  override ngOnInit() {
    super.ngOnInit()
    this.openingStockRevisionService.resetProcessingStatus()
    this.openingStockRevisionFormValue.set(OpeningStockRevisionFormDefinition.createDefault(this.product()))
  }

  clearQuantityAndCost() {
    this.openingStockRevisionFormValue.update(formValue => ({
      ...formValue, quantity: null, unitCost: null, costUnitId: formValue.unitId
    }))
  }

  clearCost() {
    this.openingStockRevisionFormValue.update(formValue => ({...formValue, unitCost: null}))
  }

  cancel() {
    this.cancelled.emit()
  }

  previewRevision() {
    const openingStockRevisionRequest = OpeningStockRevisionFormDefinition.toRequest(
      this.product(), this.openingStockRevisionFormValue()
    )
    this.apiService.preview(openingStockRevisionRequest, {
      onSuccess: (openingStockRevisionPreview) => {
        this.preview.set(openingStockRevisionPreview)
        this.previewVisible.set(true)
      }
    })
  }

  saveRevision() {
    const openingStockRevisionRequest = OpeningStockRevisionFormDefinition.toRequest(
      this.product(), this.openingStockRevisionFormValue()
    )
    this.openingStockRevisionService.revise(openingStockRevisionRequest, {
      onSuccess: (revisedOpeningStock) => {
        this.openingStockDeclarationService.applyRevisedLine(revisedOpeningStock)
        this.previewVisible.set(false)
        this.revised.emit()
      },
      onFail: () => this.previewVisible.set(false)
    })
  }
}
