import {Component, input} from '@angular/core'
import {MenuItem} from 'primeng/api'
import {Breadcrumb} from 'primeng/breadcrumb'

@Component({
  selector: 'esr-breadcrumb',
  template: `
    <p-breadcrumb [model]="items()" [style]="{'padding': '0px'}">
      <ng-template #separator>/</ng-template>
    </p-breadcrumb>
  `,
  imports: [Breadcrumb]
})
export class BreadcrumbComponent {
  readonly items = input<MenuItem[]>([])
}
