import {Component, signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import * as path from 'path'
import * as sass from 'sass'
import {PRINT_DIRECTIVES} from './print-directives'
import {PrintDocumentComponent} from './print-document.component'
import {PrintPaperPreset} from './print-layout.model'
import {createPresetPrintLayout} from './print-layout.util'

@Component({
  imports: [PrintDocumentComponent, ...PRINT_DIRECTIVES],
  template: `
    <esr-print-document [layout]="layout()">
      @if (withHeader()) {
        <ng-template esrPrintHeader><span id="header">Header</span></ng-template>
      }
      <p id="body">Body</p>
      <p id="hide" esrPrintHide>Hidden</p>
      <p id="only" esrPrintOnly>Only</p>
      <p id="keep" esrPrintKeepTogether>Keep</p>
      <p id="break" esrPrintBreakBefore>Break</p>
      <ng-template esrPrintFooter><span id="footer">Footer</span></ng-template>
    </esr-print-document>
  `
})
class HostComponent {
  readonly layout = signal(createPresetPrintLayout(PrintPaperPreset.A4))
  readonly withHeader = signal(true)
}

describe('PrintDocumentComponent', () => {
  // jest-preset-angular strips styleUrls, so the component's own stylesheet must be injected for computed-style checks
  const componentStyleElement = document.createElement('style')
  componentStyleElement.textContent = sass.compile(path.resolve(__dirname, 'print-document.component.scss'), {
    loadPaths: ['node_modules', 'src'],
    quietDeps: true,
    logger: sass.Logger.silent,
  }).css
  beforeAll(() => document.head.appendChild(componentStyleElement))
  afterAll(() => componentStyleElement.remove())

  let fixture: ReturnType<typeof TestBed.createComponent<HostComponent>>
  let root: HTMLElement
  const query = (selector: string) => root.querySelector(selector)

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent)
    root = fixture.nativeElement
    fixture.detectChanges()
  })

  it('projects arbitrary content and renders header and footer templates around it', () => {
    expect(query('.esr-print-doc__header #header')).not.toBeNull()
    expect(query('.esr-print-doc__body #body')).not.toBeNull()
    expect(query('.esr-print-doc__footer #footer')).not.toBeNull()
  })

  it('works without a header template', () => {
    fixture.componentInstance.withHeader.set(false)
    fixture.detectChanges()
    expect(query('.esr-print-doc__header')).toBeNull()
    expect(query('#body')).not.toBeNull()
  })

  it('marks elements through the directives', () => {
    expect(query('#hide')?.classList).toContain('esr-print-hide')
    expect(query('#only')?.classList).toContain('esr-print-only')
    expect(query('#keep')?.classList).toContain('esr-print-keep-together')
    expect(query('#break')?.classList).toContain('esr-print-break-before')
  })

  it('exposes layout variables and kind classes', () => {
    const doc = query('esr-print-document') as HTMLElement
    expect(doc.classList).toContain('esr-print-doc--paged')
    expect(doc.style.getPropertyValue('--esr-print-width')).toBe('210mm')

    fixture.componentInstance.layout.set(createPresetPrintLayout(PrintPaperPreset.RECEIPT_58MM))
    fixture.detectChanges()
    expect(doc.classList).toContain('esr-print-doc--receipt')
    expect(doc.style.getPropertyValue('--esr-print-width')).toBe('58mm')
    expect(doc.style.getPropertyValue('--esr-print-printable-width')).toBe('48mm')
  })

  it('applies hide/only/break semantics through the shipped stylesheet', () => {
    document.body.appendChild(root)
    try {
      expect(getComputedStyle(query('#only')!).display).not.toBe('none')
      expect(getComputedStyle(query('#break')!).breakBefore).toBe('page')

      fixture.componentInstance.layout.set(createPresetPrintLayout(PrintPaperPreset.RECEIPT_80MM))
      fixture.detectChanges()
      expect(getComputedStyle(query('#break')!).breakBefore).not.toBe('page')
    } finally {
      root.remove()
    }
  })

  it('hides esrPrintOnly outside of a document surface', () => {
    const stray = document.createElement('p')
    stray.className = 'esr-print-only'
    document.body.appendChild(stray)
    try {
      expect(getComputedStyle(stray).display).toBe('none')
    } finally {
      stray.remove()
    }
  })
})
