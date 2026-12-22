import {Pipe, PipeTransform} from '@angular/core'

interface CurrentRate {
  currentRatePercentage?: number | null
  currentRateFlatAmount?: number | null
}

@Pipe({
  name: 'currentRateLabel', standalone: true
})
export class CurrentRateLabelPipe implements PipeTransform {
  transform(currentRate: CurrentRate): string {
    if (currentRate.currentRatePercentage != null) return `${currentRate.currentRatePercentage}%`
    if (currentRate.currentRateFlatAmount != null) return String(currentRate.currentRateFlatAmount)
    return '--'
  }
}
