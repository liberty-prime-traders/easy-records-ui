import {StockCountStatus} from '../../../../api/location-level/retail/stock-count/stock-count-status.enum'
import {LibertySeverity} from '../../../../utils/types/severity'
import {StockCountStatusSeverityPipe} from './stock-count-status-severity.pipe'

describe('StockCountStatusSeverityPipe', () => {
  const pipe = new StockCountStatusSeverityPipe()

  it.each([
    [StockCountStatus.DRAFT, LibertySeverity.SECONDARY],
    [StockCountStatus.OPEN, LibertySeverity.SUCCESS],
    [StockCountStatus.REVIEW, LibertySeverity.WARN],
    [StockCountStatus.CLOSING, LibertySeverity.CONTRAST],
    [StockCountStatus.CLOSED, LibertySeverity.INFO]
  ])('maps %s to its status severity', (status, severity) => {
    expect(pipe.transform(status)).toBe(severity)
  })

  it('uses the secondary severity when status is absent', () => {
    expect(pipe.transform()).toBe(LibertySeverity.SECONDARY)
  })
})
