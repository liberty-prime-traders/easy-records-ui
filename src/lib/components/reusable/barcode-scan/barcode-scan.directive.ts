import {computed, DestroyRef, Directive, ElementRef, inject, input, output} from '@angular/core'
import {BarcodeScanReceiver, BarcodeScanRegistry} from './barcode-scan-registry.service'

@Directive({
  selector: '[esrBarcodeScan]',
  exportAs: 'esrBarcodeScan',
  host: {
    '(focusin)': 'barcodeScanRegistry.bringToTop(this)'
  }
})
export class BarcodeScanDirective implements BarcodeScanReceiver {

  readonly activelyListenForScans = input(true)
  readonly barcodeScanned = output<string>()

  protected readonly barcodeScanRegistry = inject(BarcodeScanRegistry)
  private readonly hostElement: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement

  // Visibility is not a signal, so a hidden top receiver still reads as ready; the keydown check skips it
  readonly readyForScans = computed(() =>
    this.activelyListenForScans() && this.barcodeScanRegistry.topReceiver() === this
  )

  constructor() {
    this.barcodeScanRegistry.register(this)
    inject(DestroyRef).onDestroy(() => this.barcodeScanRegistry.unregister(this))
  }

  // A host with display: contents has no box, so checkVisibility reports it hidden
  isListening(): boolean {
    return this.activelyListenForScans()
      && this.hostElement.checkVisibility({visibilityProperty: true, opacityProperty: true})
  }

  receiveScan(barcodeValue: string) {
    this.barcodeScanned.emit(barcodeValue)
  }
}
