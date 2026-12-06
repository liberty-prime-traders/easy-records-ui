export interface BarcodeScanTiming {
  maxKeyGapMs: number
  maxTerminatorGapMs: number
  minLength: number
  maxLength: number
}

// Scanners send a key every few ms; even a fast typist leaves 60ms+ between keys, and never keeps
// a sub-40ms pace across the 8+ digits the shortest barcode (EAN-8) needs
export const DEFAULT_BARCODE_SCAN_TIMING: BarcodeScanTiming = {
  maxKeyGapMs: 40,
  maxTerminatorGapMs: 100,
  minLength: 8,
  maxLength: 14
}

export interface ScanKey {
  digit?: string
  typedText: string
  isTerminator: boolean
}

export type BarcodeKeyDecision = 'start' | 'pass' | 'hold' | 'scan'

export interface BarcodeKeyOutcome {
  decision: BarcodeKeyDecision
  releasedText: string
  barcodeValue?: string
}

const DIGIT_CODE = /^(?:Digit|Numpad)([0-9])$/
const TERMINATOR_CODES = new Set(['Enter', 'NumpadEnter', 'Tab'])

// Read from the physical key, so a scanner is recognised on AZERTY and other layouts where the
// digit row types symbols; typedText keeps what the key really typed, for giving it back
export function scanKeyOf(keyboardEvent: KeyboardEvent): ScanKey {
  const digit = DIGIT_CODE.exec(keyboardEvent.code)?.[1]
  return {
    digit,
    typedText: keyboardEvent.key.length === 1 ? keyboardEvent.key : '',
    isTerminator: TERMINATOR_CODES.has(keyboardEvent.code)
  }
}

// The first key of a burst always reaches the page, since nothing tells it apart from typing yet;
// every later fast digit is held back, and given back as releasedText if the burst is not a scan
export class BarcodeScanDetector {

  private burstDigits = ''
  private burstTypedTexts: string[] = []
  private lastKeyAt = Number.NEGATIVE_INFINITY

  constructor(private readonly barcodeScanTiming: BarcodeScanTiming = DEFAULT_BARCODE_SCAN_TIMING) {}

  onKey(scanKey: ScanKey, timestamp: number): BarcodeKeyOutcome {
    const gapSinceLastKey = timestamp - this.lastKeyAt
    const continuesBurst = this.burstDigits.length > 0 && gapSinceLastKey <= this.barcodeScanTiming.maxKeyGapMs

    if (scanKey.digit) {
      if (!continuesBurst || this.burstDigits.length >= this.barcodeScanTiming.maxLength) {
        const releasedText = this.reset()
        this.burstDigits = scanKey.digit
        this.burstTypedTexts = [scanKey.typedText]
        this.lastKeyAt = timestamp
        return {decision: 'start', releasedText}
      }
      this.burstDigits += scanKey.digit
      this.burstTypedTexts.push(scanKey.typedText)
      this.lastKeyAt = timestamp
      return {decision: 'hold', releasedText: ''}
    }

    const endsScan = scanKey.isTerminator
      && this.burstDigits.length >= this.barcodeScanTiming.minLength
      && gapSinceLastKey <= this.barcodeScanTiming.maxTerminatorGapMs
    if (endsScan) {
      const barcodeValue = this.burstDigits
      const releasedText = this.reset()
      return {decision: 'scan', releasedText, barcodeValue}
    }
    return {decision: 'pass', releasedText: this.reset()}
  }

  flush(): string {
    return this.reset()
  }

  get isHolding(): boolean {
    return this.burstDigits.length > 1
  }

  private reset(): string {
    const heldText = this.burstTypedTexts.slice(1).join('')
    this.burstDigits = ''
    this.burstTypedTexts = []
    this.lastKeyAt = Number.NEGATIVE_INFINITY
    return heldText
  }
}
