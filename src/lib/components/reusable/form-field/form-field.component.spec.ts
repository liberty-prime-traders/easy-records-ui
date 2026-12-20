import {TestBed} from '@angular/core/testing'
import {FormFieldLayout} from './form-field-layout'
import {FormFieldComponent} from './form-field.component'

describe('FormFieldComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({imports: [FormFieldComponent]})
  })

  it('keeps breakpoint-only horizontal columns as declared, without forcing full width on mobile', () => {
    const fixture = TestBed.createComponent(FormFieldComponent)
    fixture.componentRef.setInput('contentClass', 'md:col-9 p-0')
    fixture.detectChanges()

    expect(fixture.componentInstance.effectiveContentClass()).toContain('md:col-9')
    expect(fixture.componentInstance.effectiveContentClass()).not.toContain('w-full')
    expect(fixture.componentInstance.effectiveLabelClass()).toContain('col-2')
    expect(fixture.componentInstance.effectiveLabelClass()).not.toContain('w-full')
    expect(fixture.componentInstance.rightPadding()).toBe(0)
  })

  it('leaves vertical fields outside horizontal responsive width handling', () => {
    const fixture = TestBed.createComponent(FormFieldComponent)
    fixture.componentRef.setInput('layout', FormFieldLayout.VERTICAL)
    fixture.componentRef.setInput('contentClass', 'col-9')
    fixture.detectChanges()

    expect(fixture.componentInstance.effectiveContentClass()).not.toContain('w-full')
    expect(fixture.componentInstance.effectiveLabelClass()).not.toContain('md:col-2')
    expect(fixture.componentInstance.rightPadding()).toBe(0)
  })

  it('merges parent utility classes and lets the parent override default left padding', () => {
    const fixture = TestBed.createComponent(FormFieldComponent)
    fixture.componentRef.setInput('layout', FormFieldLayout.VERTICAL)
    fixture.componentRef.setInput('containerClass', 'pl-0 w-full')
    fixture.detectChanges()

    expect(fixture.componentInstance.effectiveLayoutClass()).not.toContain('pl-4')
    expect((fixture.nativeElement as HTMLElement).firstElementChild?.className).toContain('pl-0')
    expect((fixture.nativeElement as HTMLElement).firstElementChild?.className).toContain('w-full')
  })
})
