import {HttpErrorResponse} from '@angular/common/http'
import {computed, inject, Injectable, signal} from '@angular/core'
import {MessageService} from 'primeng/api'
import {LocationProductPaginatedSearchService} from '../../../../api/location-level/retail/location-product/location-product-paginated-search.service'
import {LocationProduct} from '../../../../api/location-level/retail/location-product/location-product.model'
import {OpeningStockBulkLine, OpeningStockLine} from '../../../../api/location-level/retail/opening-stock/opening-stock.model'
import {OpeningStockService} from '../../../../api/location-level/retail/opening-stock/opening-stock.service'
import {parseError} from '../../../../utils/errors'
import {OpeningStockDraftLine} from './opening-stock-draft-line.model'

@Injectable({providedIn: 'root'})
export class OpeningStockDeclarationService {
  private readonly openingStockService = inject(OpeningStockService)
  private readonly locationProductSearchService = inject(LocationProductPaginatedSearchService)

  private readonly drafts = signal(new Map<string, OpeningStockDraftLine>())
  private readonly declaredProductIds = signal(new Set<string>())
  readonly saving = this.openingStockService.selectLoading

  readonly canDeclare = computed(() =>
    Array.from(this.drafts().values()).some(draft => draft.quantity > 0 && draft.unitCost > 0)
  )

  isDeclared(product: LocationProduct): boolean {
    return this.declaredProductIds().has(product.id as string)
  }

  draftFor(product: LocationProduct): OpeningStockDraftLine {
    return this.drafts().get(product.id as string) ?? {quantity: 0, unitId: product.baseUnitId, unitCost: 0}
  }

  updateDraft(product: LocationProduct, changes: Partial<OpeningStockDraftLine>) {
    this.drafts.update(drafts => {
      const next = new Map(drafts)
      next.set(product.id as string, {...this.draftFor(product), ...changes})
      return next
    })
  }

  declareAll(messageService: MessageService) {
    const lines: Partial<OpeningStockLine>[] = Array.from(this.drafts().entries())
      .filter(([, draft]) => draft.quantity > 0 && draft.unitCost > 0)
      .map(([locationProductId, draft]) => ({
        locationProductId, quantity: draft.quantity, quantityUnitId: draft.unitId, unitCost: draft.unitCost
      }))

    if (lines.length === 0) return

    this.openingStockService.declareInitialStock(lines, {
      onSuccess: (result) => this.onDeclared(Array.isArray(result) ? result : [result], messageService),
      onFail: (error) => this.onDeclareFailed(error, messageService)
    })
  }

  declareBulk(lines: OpeningStockBulkLine[], messageService: MessageService, onSuccess: () => void) {
    this.openingStockService.bulkDeclareInitialStock(lines, {
      onSuccess: (result) => {
        this.onDeclared(Array.isArray(result) ? result : [result], messageService)
        onSuccess()
      },
      onFail: (error) => this.onDeclareFailed(error, messageService)
    })
  }

  applyRevisedLine(revisedLine: OpeningStockLine) {
    this.showOpeningStock([revisedLine])
  }

  private showOpeningStock(lines: OpeningStockLine[]) {
    const currentProducts = this.locationProductSearchService.selectAll()
    const updatedProducts: LocationProduct[] = lines.flatMap(line => {
      const existing = currentProducts.find(product => product.id === line.locationProductId)
      return existing ? [{
        ...existing,
        openingStockBreakdown: line.breakdown,
        openingStockId: line.id as string,
        openingStockTotalCost: line.totalCost
      }] : []
    })

    this.locationProductSearchService.pushToPaginatedEntities(updatedProducts)
  }

  private onDeclared(declaredLines: OpeningStockLine[], messageService: MessageService) {
    this.showOpeningStock(declaredLines)

    this.drafts.update(drafts => {
      const next = new Map(drafts)
      declaredLines.forEach(line => next.delete(line.locationProductId as string))
      return next
    })

    this.declaredProductIds.update(productIds => {
      const next = new Set(productIds)
      declaredLines.forEach(line => next.add(line.locationProductId as string))
      return next
    })

    messageService.add({
      severity: 'success',
      summary: 'Opening stock declared successfully',
      detail: 'It may take a few minutes for remaining stock to be updated in the system.'
    })
  }

  private onDeclareFailed(error: HttpErrorResponse, messageService: MessageService) {
    const otherErrors = error.error.body ?? ['Please try again later.']
    messageService.add({
      severity: 'error',
      summary: parseError(error)[0] || 'Failed to declare opening stock',
      detail: otherErrors.join(', ')
    })
  }
}
