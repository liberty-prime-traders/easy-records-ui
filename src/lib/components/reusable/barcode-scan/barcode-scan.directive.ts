import {computed, DestroyRef, Directive, DOCUMENT, ElementRef, inject, input, output} from '@angular/core'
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
  private readonly document = inject(DOCUMENT)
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
  isVisible(): boolean {
    return this.hostElement.checkVisibility({visibilityProperty: true, opacityProperty: true})
  }

  isAcceptingScans(): boolean {
    return this.activelyListenForScans() && !this.isBehindOpenDialog()
  }

  // Dialogs render only while open, and a modal one leaves the page behind it visible to checkVisibility
  private isBehindOpenDialog(): boolean {
    const openDialogs = this.document.querySelectorAll('[aria-modal="true"]')
    const topOpenDialog = openDialogs.item(openDialogs.length - 1)
    return topOpenDialog !== null && !topOpenDialog.contains(this.hostElement)
  }

  receiveScan(barcodeValue: string) {
    this.barcodeScanned.emit(barcodeValue)
  }
}
