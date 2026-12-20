import {Pipe, PipeTransform} from '@angular/core'

@Pipe({
  name: 'plural', standalone: true
})
export class PluralPipe implements PipeTransform {
  transform(value: number | null | undefined, singular: string, plural?: string): string {
    if (value === null || value === undefined) return ''
    const noun = value === 1 ? singular : (plural ?? `${singular}s`)
    return `${value} ${noun}`
  }
}
