import {Location} from '@angular/common'
import {Component, inject} from '@angular/core'
import {RouterLink} from '@angular/router'
import {ButtonDirective} from 'primeng/button'

@Component({
  selector: 'esr-access-denied',
  imports: [
    ButtonDirective,
    RouterLink
  ],
  template: `
    <div class="flex flex-column align-items-center gap-4 p-5 text-center">
      <i class="pi pi-compass text-6xl text-color-secondary"></i>
      <h1 class="m-0">You wandered somewhere you shouldn't be</h1>

      <p class="m-0 line-height-3 font-italic text-color-secondary">
        You followed a link down a corridor long,<br>
        past shelves that are stocked but a till that's gone wrong.<br>
        This door isn't locked out of malice or spite,<br>
        it just isn't one this place opens tonight.<br>
        So turn on your heel, take the way that you came,<br>
        the rest of the shop is still yours all the same.
      </p>

      <div class="flex gap-2">
        <button pButton severity="secondary" (click)="goBack()">
          <i class="pi pi-arrow-left"></i>
          <span>Go back</span>
        </button>
        <a pButton routerLink="/">
          <i class="pi pi-home"></i>
          <span>Home</span>
        </a>
      </div>
    </div>
  `
})
export class AccessDeniedComponent {
  private readonly location = inject(Location)

  goBack() {
    this.location.back()
  }
}
