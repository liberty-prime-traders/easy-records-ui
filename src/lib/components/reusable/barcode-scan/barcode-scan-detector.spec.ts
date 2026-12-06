import {BarcodeScanDetector, ScanKey, scanKeyOf} from './barcode-scan-detector'

const TERMINATOR: ScanKey = {typedText: '', isTerminator: true}

const digitKey = (digit: string, typedText = digit): ScanKey => ({digit, typedText, isTerminator: false})
const digitKeysOf = (digits: string): ScanKey[] => digits.split('').map(digit => digitKey(digit))

function pressKeys(barcodeScanDetector: BarcodeScanDetector, scanKeys: ScanKey[], keyGapMs: number, startAt = 1000) {
  return scanKeys.map((scanKey, keyIndex) => barcodeScanDetector.onKey(scanKey, startAt + keyIndex * keyGapMs))
}

describe('BarcodeScanDetector', () => {

  it('takes a fast EAN-13 burst ended by Enter as a scan, holding every digit after the first', () => {
    const outcomes = pressKeys(new BarcodeScanDetector(), [...digitKeysOf('4006381333931'), TERMINATOR], 8)

    expect(outcomes[0].decision).toBe('start')
    expect(outcomes.slice(1, 13).every(outcome => outcome.decision === 'hold')).toBeTrue()
    expect(outcomes[13]).toEqual({decision: 'scan', releasedText: '006381333931', barcodeValue: '4006381333931'})
  })

  it('accepts the shortest and longest barcode lengths', () => {
    const ean8 = pressKeys(new BarcodeScanDetector(), [...digitKeysOf('96385074'), TERMINATOR], 8)
    const gtin14 = pressKeys(new BarcodeScanDetector(), [...digitKeysOf('10012345678902'), TERMINATOR], 8)

    expect(ean8.at(-1)!.barcodeValue).toBe('96385074')
    expect(gtin14.at(-1)!.barcodeValue).toBe('10012345678902')
  })

  it('reads the digit from the physical key, and gives back the symbols an AZERTY digit row typed', () => {
    const azertyKeys = [digitKey('1', '&'), digitKey('2', 'é'), digitKey('3', '"'), digitKey('4', '\'')]
    const barcodeScanDetector = new BarcodeScanDetector()

    const scanOutcome = pressKeys(barcodeScanDetector, [...azertyKeys, ...azertyKeys, TERMINATOR], 8).at(-1)!
    const typedOutcomes = pressKeys(barcodeScanDetector, [...azertyKeys, TERMINATOR], 8, 5000)

    expect(scanOutcome.barcodeValue).toBe('12341234')
    expect(typedOutcomes.at(-1)).toEqual({decision: 'pass', releasedText: 'é"\''})
  })

  it('lets human-paced digits through untouched, even a full barcode followed by Enter', () => {
    const outcomes = pressKeys(new BarcodeScanDetector(), [...digitKeysOf('4006381333931'), TERMINATOR], 120)

    expect(outcomes.slice(0, 13).every(outcome => outcome.decision === 'start')).toBeTrue()
    expect(outcomes.every(outcome => outcome.releasedText === '')).toBeTrue()
    expect(outcomes[13].decision).toBe('pass')
  })

  it('gives back held digits when a fast burst is too short to be a barcode', () => {
    const outcomes = pressKeys(new BarcodeScanDetector(), [...digitKeysOf('1234'), TERMINATOR], 8)

    expect(outcomes[4]).toEqual({decision: 'pass', releasedText: '234'})
  })

  it('gives back held digits when a letter breaks the burst', () => {
    const letterKey: ScanKey = {typedText: 'a', isTerminator: false}
    const outcomes = pressKeys(new BarcodeScanDetector(), [...digitKeysOf('400638'), letterKey], 8)

    expect(outcomes[6]).toEqual({decision: 'pass', releasedText: '00638'})
  })

  it('gives back held digits and starts over when a slow digit follows a burst', () => {
    const barcodeScanDetector = new BarcodeScanDetector()
    pressKeys(barcodeScanDetector, digitKeysOf('123'), 8)

    expect(barcodeScanDetector.onKey(digitKey('4'), 2000)).toEqual({decision: 'start', releasedText: '23'})
  })

  it('refuses a terminator that comes too long after the last digit', () => {
    const barcodeScanDetector = new BarcodeScanDetector()
    pressKeys(barcodeScanDetector, digitKeysOf('4006381333931'), 8)

    const outcome = barcodeScanDetector.onKey(TERMINATOR, 1000 + 12 * 8 + 150)

    expect(outcome).toEqual({decision: 'pass', releasedText: '006381333931'})
  })

  it('splits a burst longer than any barcode, giving back what it held', () => {
    const outcomes = pressKeys(new BarcodeScanDetector(), digitKeysOf('123456789012345'), 8)

    expect(outcomes[14]).toEqual({decision: 'start', releasedText: '2345678901234'})
  })

  it('flush gives back what it holds and forgets the burst', () => {
    const barcodeScanDetector = new BarcodeScanDetector()
    pressKeys(barcodeScanDetector, digitKeysOf('4006'), 8)

    expect(barcodeScanDetector.isHolding).toBeTrue()
    expect(barcodeScanDetector.flush()).toBe('006')
    expect(barcodeScanDetector.isHolding).toBeFalse()
    expect(barcodeScanDetector.onKey(TERMINATOR, 1040).decision).toBe('pass')
  })
})

describe('scanKeyOf', () => {

  it('takes digits from the digit row and the numpad, and Enter, NumpadEnter and Tab as terminators', () => {
    expect(scanKeyOf(new KeyboardEvent('keydown', {code: 'Digit7', key: 'è'}))).toEqual(
      {digit: '7', typedText: 'è', isTerminator: false}
    )
    expect(scanKeyOf(new KeyboardEvent('keydown', {code: 'Numpad3', key: '3'})).digit).toBe('3')
    expect(scanKeyOf(new KeyboardEvent('keydown', {code: 'NumpadEnter', key: 'Enter'})).isTerminator).toBeTrue()
    expect(scanKeyOf(new KeyboardEvent('keydown', {code: 'Tab', key: 'Tab'}))).toEqual(
      {digit: undefined, typedText: '', isTerminator: true}
    )
  })
})
