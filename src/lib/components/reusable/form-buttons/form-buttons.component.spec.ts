import {TestBed} from '@angular/core/testing'
import {FormButtonsComponent} from './form-buttons.component'

describe('FormButtonsComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({imports: [FormButtonsComponent]})
  })

  it('stacks actions on mobile only when opted in', () => {
    const fixture = TestBed.createComponent(FormButtonsComponent)
    fixture.componentRef.setInput('stackActionsOnMobile', true)
    fixture.detectChanges()

    expect(fixture.componentInstance.actionRowClass()).toContain('flex-column md:flex-row')
    expect(fixture.componentInstance.errorSummaryClass()).toBe('w-full mt-2')
    expect(fixture.componentInstance.buttonGroupClass()).toContain('justify-content-between md:justify-content-end')
  })

  it('keeps the existing horizontal action layout by default', () => {
    const fixture = TestBed.createComponent(FormButtonsComponent)
    fixture.detectChanges()

    expect(fixture.componentInstance.actionRowClass()).not.toContain('flex-column')
    expect(fixture.componentInstance.errorSummaryClass()).toBe('')
    expect(fixture.componentInstance.buttonGroupClass()).toContain('justify-content-end')
    expect(fixture.componentInstance.buttonGroupClass()).not.toContain('justify-content-between')
  })
})
