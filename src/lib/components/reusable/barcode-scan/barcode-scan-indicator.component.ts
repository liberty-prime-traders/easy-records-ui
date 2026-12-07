import {Component, computed, input} from '@angular/core'
import {BarcodeScanDirective} from './barcode-scan.directive'

@Component({
  selector: 'esr-barcode-scan-indicator',
  template: `
    <i class="pi pi-barcode"
       [class.text-primary]="readyForScans()"
       [class.text-color-secondary]="!readyForScans()"
       [title]="readyForScans() ? 'Scanner ready: scan anywhere on the page' : 'Scanner paused'">
    </i>
  `
})
export class BarcodeScanIndicatorComponent {
  readonly barcodeScanDirective = input.required<BarcodeScanDirective>()
  readonly readyForScans = computed(() => this.barcodeScanDirective().readyForScans())
}
