import {DOCUMENT, inject, Injectable, signal} from '@angular/core'
import {BarcodeScanDetector, DEFAULT_BARCODE_SCAN_TIMING, scanKeyOf} from './barcode-scan-detector'

export interface BarcodeScanReceiver {
  isVisible(): boolean
  isAcceptingScans(): boolean
  receiveScan(barcodeValue: string): void
}

interface EditableFieldSnapshot {
  editableField: HTMLInputElement | HTMLTextAreaElement
  value: string
  selectionStart: number | null
  selectionEnd: number | null
}

@Injectable({providedIn: 'root'})
export class BarcodeScanRegistry {

  private readonly document = inject(DOCUMENT)
  // Newest or most recently focused last: the topmost visible receiver takes a scan, like the topmost dialog
  private readonly receiverStack = signal<BarcodeScanReceiver[]>([])
  readonly topReceiver = () => this.receiverStack().at(-1)
  private readonly barcodeScanDetector = new BarcodeScanDetector()
  private releaseTimer?: ReturnType<typeof setTimeout>
  private burstStartSnapshot?: EditableFieldSnapshot
  private heldWidgetKeydowns: KeyboardEvent[] = []
  private replayingHeldKeydowns = false
  private lastScanAt = Number.NEGATIVE_INFINITY

  // Capture phase, so a scan is taken before any focused field or shortcut handler sees its keys
  private readonly keydownListener = (keyboardEvent: KeyboardEvent) => this.onKeydown(keyboardEvent)

  register(barcodeScanReceiver: BarcodeScanReceiver) {
    if (this.receiverStack().length === 0) {
      this.document.addEventListener('keydown', this.keydownListener, {capture: true})
    }
    this.receiverStack.update(receivers => [...receivers, barcodeScanReceiver])
  }

  bringToTop(barcodeScanReceiver: BarcodeScanReceiver) {
    if (this.topReceiver() !== barcodeScanReceiver) {
      this.receiverStack.update(receivers => [...this.without(receivers, barcodeScanReceiver), barcodeScanReceiver])
    }
  }

  unregister(barcodeScanReceiver: BarcodeScanReceiver) {
    this.receiverStack.update(receivers => this.without(receivers, barcodeScanReceiver))
    if (this.receiverStack().length === 0) {
      this.document.removeEventListener('keydown', this.keydownListener, {capture: true})
      this.releaseHeldText()
    }
  }

  private onKeydown(keyboardEvent: KeyboardEvent) {
    if (this.replayingHeldKeydowns) {
      return
    }
    const ignoreEvent = keyboardEvent.ctrlKey || keyboardEvent.metaKey || keyboardEvent.altKey
      || keyboardEvent.isComposing || keyboardEvent.repeat
    if (ignoreEvent) {
      this.releaseHeldText()
      return
    }

    const scanKey = scanKeyOf(keyboardEvent)
    // Scanners with a CR+LF or Enter+Tab suffix send a second terminator, which would submit a form or open a select
    if (scanKey.isTerminator && this.followsScan(keyboardEvent.timeStamp)) {
      this.swallow(keyboardEvent)
      return
    }
    const barcodeKeyOutcome = this.barcodeScanDetector.onKey(scanKey, keyboardEvent.timeStamp)
    if (barcodeKeyOutcome.decision === 'start' || barcodeKeyOutcome.decision === 'pass') {
      this.replayHeldWidgetKeydowns()
    }
    if (barcodeKeyOutcome.decision !== 'scan') {
      this.insertIntoFocusedField(barcodeKeyOutcome.releasedText)
    }

    switch (barcodeKeyOutcome.decision) {
      case 'start':
        this.burstStartSnapshot = this.snapshotFocusedField()
        this.cancelRelease()
        if (!this.burstStartSnapshot && this.topVisibleReceiver()) {
          this.holdWidgetKeydown(keyboardEvent)
          this.scheduleRelease()
        }
        return
      case 'hold':
        this.swallow(keyboardEvent)
        if (this.heldWidgetKeydowns.length > 0) {
          this.heldWidgetKeydowns.push(keyboardEvent)
        }
        this.scheduleRelease()
        return
      case 'scan': {
        this.swallow(keyboardEvent)
        this.cancelRelease()
        this.heldWidgetKeydowns = []
        this.lastScanAt = keyboardEvent.timeStamp
        const topVisibleReceiver = this.topVisibleReceiver()
        if (!topVisibleReceiver) {
          // No scanner on screen: the barcode stays typed, but its Enter must not submit a form
          this.burstStartSnapshot = undefined
          this.insertIntoFocusedField(barcodeKeyOutcome.releasedText)
          return
        }
        this.restoreBurstStartSnapshot()
        // A paused receiver drops the scan: passing it down the stack or typing it would land it somewhere unintended
        if (topVisibleReceiver.isAcceptingScans()) {
          topVisibleReceiver.receiveScan(barcodeKeyOutcome.barcodeValue!)
        }
        return
      }
      case 'pass':
        this.cancelRelease()
    }
  }

  private followsScan(timestamp: number): boolean {
    return timestamp - this.lastScanAt <= DEFAULT_BARCODE_SCAN_TIMING.maxTerminatorGapMs
  }

  private topVisibleReceiver(): BarcodeScanReceiver | undefined {
    return [...this.receiverStack()].reverse().find(barcodeScanReceiver => barcodeScanReceiver.isVisible())
  }

  private without(receivers: BarcodeScanReceiver[], barcodeScanReceiver: BarcodeScanReceiver): BarcodeScanReceiver[] {
    return receivers.filter(registeredReceiver => registeredReceiver !== barcodeScanReceiver)
  }

  private swallow(keyboardEvent: KeyboardEvent) {
    keyboardEvent.preventDefault()
    keyboardEvent.stopImmediatePropagation()
  }

  private scheduleRelease() {
    this.cancelRelease()
    this.releaseTimer = setTimeout(() => this.releaseHeldText(), DEFAULT_BARCODE_SCAN_TIMING.maxTerminatorGapMs)
  }

  private cancelRelease() {
    clearTimeout(this.releaseTimer)
    this.releaseTimer = undefined
  }

  private holdWidgetKeydown(keyboardEvent: KeyboardEvent) {
    this.swallow(keyboardEvent)
    this.heldWidgetKeydowns = [keyboardEvent]
  }

  // Replayed keydowns are untrusted, so they reach the widget's own key handlers but type nothing by default
  private replayHeldWidgetKeydowns() {
    const heldWidgetKeydowns = this.heldWidgetKeydowns
    this.heldWidgetKeydowns = []
    this.replayingHeldKeydowns = true
    try {
      heldWidgetKeydowns.forEach(heldKeydown => heldKeydown.target?.dispatchEvent(this.copyOf(heldKeydown)))
    } finally {
      this.replayingHeldKeydowns = false
    }
  }

  private copyOf(keyboardEvent: KeyboardEvent): KeyboardEvent {
    return new KeyboardEvent(keyboardEvent.type, {
      key: keyboardEvent.key,
      code: keyboardEvent.code,
      location: keyboardEvent.location,
      shiftKey: keyboardEvent.shiftKey,
      bubbles: true,
      cancelable: true,
      composed: true
    })
  }

  private releaseHeldText() {
    this.cancelRelease()
    if (this.heldWidgetKeydowns.length > 0) {
      this.barcodeScanDetector.flush()
      this.replayHeldWidgetKeydowns()
      return
    }
    if (this.barcodeScanDetector.isHolding) {
      this.insertIntoFocusedField(this.barcodeScanDetector.flush())
    } else {
      this.barcodeScanDetector.flush()
    }
  }

  private snapshotFocusedField(): EditableFieldSnapshot | undefined {
    const editableField = this.focusedEditableField()
    if (!editableField) {
      return undefined
    }
    return {
      editableField,
      value: editableField.value,
      selectionStart: this.selectionStartOf(editableField),
      selectionEnd: this.selectionEndOf(editableField)
    }
  }

  // The burst's first digit was typed into the focused field before the burst was known to be a scan
  private restoreBurstStartSnapshot() {
    const burstStartSnapshot = this.burstStartSnapshot
    this.burstStartSnapshot = undefined
    if (!burstStartSnapshot || burstStartSnapshot.editableField.value === burstStartSnapshot.value) {
      return
    }
    burstStartSnapshot.editableField.value = burstStartSnapshot.value
    const {editableField, selectionStart, selectionEnd} = burstStartSnapshot
    if (selectionStart !== null && selectionEnd !== null) {
      editableField.setSelectionRange(selectionStart, selectionEnd)
    }
    burstStartSnapshot.editableField.dispatchEvent(new Event('input', {bubbles: true}))
  }

  private insertIntoFocusedField(text: string) {
    const editableField = this.focusedEditableField()
    if (!text || !editableField) {
      return
    }
    const selectionStart = this.selectionStartOf(editableField)
    const selectionEnd = this.selectionEndOf(editableField)
    if (selectionStart === null || selectionEnd === null) {
      editableField.value += text
    } else {
      editableField.setRangeText(text, selectionStart, selectionEnd, 'end')
    }
    editableField.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: text}))
  }

  private focusedEditableField(): HTMLInputElement | HTMLTextAreaElement | undefined {
    const activeElement = this.document.activeElement
    if (activeElement instanceof HTMLTextAreaElement && !activeElement.readOnly) {
      return activeElement
    }
    if (activeElement instanceof HTMLInputElement && !activeElement.readOnly && !activeElement.disabled) {
      return activeElement
    }
    return undefined
  }

  // Number, email and similar inputs throw on selection access instead of returning null
  private selectionStartOf(editableField: HTMLInputElement | HTMLTextAreaElement): number | null {
    try {
      return editableField.selectionStart
    } catch {
      return null
    }
  }

  private selectionEndOf(editableField: HTMLInputElement | HTMLTextAreaElement): number | null {
    try {
      return editableField.selectionEnd
    } catch {
      return null
    }
  }
}
