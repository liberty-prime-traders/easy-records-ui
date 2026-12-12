import {Component, computed, inject, model, OnInit, output, signal} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {applyEach, form} from '@angular/forms/signals'
import {TreeNode} from 'primeng/api'
import {ButtonDirective} from 'primeng/button'
import {Select} from 'primeng/select'
import {TreeSelect} from 'primeng/treeselect'
import {AccountTreesService} from '../../../../../api/organization-level/core/account-trees/account-trees.service'
import {
  AvailableTaxTypesService
} from '../../../../../api/organization-level/core/available-tax-types/available-tax-types.service'
import {OrgTaxTypeService} from '../../../../../api/organization-level/core/org-tax-type/org-tax-type.service'
import {AvailableTaxType} from '../../../../../api/organization-level/core/available-tax-types/available-tax-type.model'
import {TaxRecoveryType} from '../../../../../api/platform-level/tax-type/tax-recovery-type.enum'
import {LibertyTreeNode} from '../../../../../utils/types/liberty-tree-node'
import {LoadingContainerComponent} from '../../../../reusable/loading-container/loading-container.component'
import {TaxCategory} from '../../../../../api/platform-level/tax-type/tax-category.enum'
import {NeedsTaxCategoryChoicePipe} from '../../../../../utils/pipes/needs-tax-category-choice.pipe'
import {TaxCategoryOptionsPipe} from '../../../../../utils/pipes/tax-category-options.pipe'
import {OrgTaxTypeAddFormDefinition} from './org-tax-type-add-form.definition'

type TaxTypeToAdd = OrgTaxTypeAddFormDefinition.FormModel & {label: string}

@Component({
  selector: 'esr-org-tax-type-add-form',
  templateUrl: 'org-tax-type-add-form.component.html',
  imports: [
    ButtonDirective,
    TreeSelect,
    FormsModule,
    LoadingContainerComponent,
    Select,
    NeedsTaxCategoryChoicePipe,
    TaxCategoryOptionsPipe
  ]
})
export class OrgTaxTypeAddFormComponent implements OnInit {

  private readonly orgJurisdictionTaxTypeService = inject(OrgTaxTypeService)
  private readonly availableTaxTypesService = inject(AvailableTaxTypesService)
  private readonly accountTreesService = inject(AccountTreesService)

  readonly allSaved = output<void>()

  readonly availableTaxTypes = this.availableTaxTypesService.selectAll
  readonly taxTypeTreeIsLoading = this.availableTaxTypesService.selectLoading
  readonly selectedTaxNodes = model<LibertyTreeNode.EntityTreeNode<AvailableTaxType>[]>([])
  readonly processingStatus = this.orgJurisdictionTaxTypeService.selectProcessingStatus
  readonly failureMessages = this.orgJurisdictionTaxTypeService.selectFailureMessages
  readonly orgTaxTypesLoading = this.orgJurisdictionTaxTypeService.selectLoading
  readonly taxTypesToAdd = signal<TaxTypeToAdd[]>([])

  readonly payableAccounts = this.accountTreesService.payable
  readonly recoverableAccounts = this.accountTreesService.recoverable
  readonly accountTreesLoading = this.accountTreesService.selectLoading

  readonly canSave = computed(() =>
    this.taxTypesToAdd().length > 0
      && this.selectedTaxNodes().length === 0
      && this.taxTypesToAddForm().valid()
  )

  readonly taxTypesToAddForm = form(
    this.taxTypesToAdd,
    (path) => applyEach(path, OrgTaxTypeAddFormDefinition.formSchema)
  )

  ngOnInit() {
    this.orgJurisdictionTaxTypeService.resetProcessingStatus()
    this.availableTaxTypesService.refetch()
    this.accountTreesService.fetch()
  }

  confirmSelection() {
    const alreadyAddedNodeIds = new Set(this.taxTypesToAdd().map(row => row.jurisdictionTaxTypeId))
    const newTaxTypes: TaxTypeToAdd[] = this.selectedTaxNodes()
      .filter(node => !alreadyAddedNodeIds.has(node.key!))
      .map(node => ({
        ...OrgTaxTypeAddFormDefinition.applyAvailableTaxType(
          {...OrgTaxTypeAddFormDefinition.defaultFormModel(), jurisdictionTaxTypeId: node.key!},
          node.data
        ),
        label: node.label!
      }))

    this.taxTypesToAdd.update(current => [...current, ...newTaxTypes])
    this.selectedTaxNodes.set([])
  }

  removeRow(jurisdictionTaxTypeId: string) {
    this.taxTypesToAdd.update(rows => rows.filter(row => row.jurisdictionTaxTypeId !== jurisdictionTaxTypeId))
  }

  onPayableChange(jurisdictionTaxTypeId: string, node?: TreeNode<string>) {
    this.taxTypesToAdd.update(rows =>
      rows.map((row) =>
        row.jurisdictionTaxTypeId === jurisdictionTaxTypeId ? {...row, payableAccountCode: node?.key ?? ''} : row
      )
    )
  }

  onRecoverableChange(jurisdictionTaxTypeId: string, node?: TreeNode<string>) {
    this.taxTypesToAdd.update(rows =>
      rows.map((row) =>
        row.jurisdictionTaxTypeId === jurisdictionTaxTypeId ? {...row, recoverableAccountCode: node?.key ?? ''} : row
      )
    )
  }

  onDefaultCategoryChange(jurisdictionTaxTypeId: string, taxCategory: TaxCategory) {
    this.taxTypesToAdd.update(rows =>
      rows.map(row => row.jurisdictionTaxTypeId === jurisdictionTaxTypeId ? {...row, defaultTaxCategory: taxCategory} : row)
    )
  }

  saveAll() {
    const payload = this.taxTypesToAdd().map(OrgTaxTypeAddFormDefinition.convertToBackendModel)
    this.orgJurisdictionTaxTypeService.post(payload, {onSuccess: () => this.allSaved.emit()})
  }

  protected readonly TaxRecoveryType = TaxRecoveryType
}
