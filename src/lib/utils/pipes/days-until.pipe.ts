import {inject, Pipe, PipeTransform} from '@angular/core'
import {daysBetween} from '../dates'
import {ZonedDatesService} from '../services/zoned-dates.service'

@Pipe({name: 'daysUntil', standalone: true})
export class DaysUntilPipe implements PipeTransform {
  private readonly zonedDatesService = inject(ZonedDatesService)

  transform(isoDate?: string | null): string {
    if (!isoDate) {
      return ''
    }
    const wholeDays = daysBetween(this.zonedDatesService.todayAtOrgZone(), isoDate)
    if (wholeDays <= 0) {
      return 'today'
    }
    return wholeDays === 1 ? 'tomorrow' : `in ${wholeDays} days`
  }
}
