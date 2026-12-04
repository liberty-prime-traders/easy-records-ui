import {AsyncPipe, NgClass, NgOptimizedImage} from '@angular/common'
import {Component, inject, model, OnInit, signal} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {Router, RouterOutlet} from '@angular/router'
import {NgxResizeObserverModule} from 'ngx-resize-observer'
import {ButtonDirective} from 'primeng/button'
import {Drawer} from 'primeng/drawer'
import {Splitter} from 'primeng/splitter'
import {Tooltip} from 'primeng/tooltip'
import {AuthenticationService} from '../../api/platform-level/authentication/authentication.service'
import {UserContextService} from '../../utils/services/auth/user-context.service'
import {SessionContextService} from '../../utils/services/session-context.service'
import {ScreenSizeService} from '../../utils/services/screen-size.service'
import {AutoStretchDirective} from '../reusable/auto-stretch.directive'
import {AutoStretchService} from '../reusable/auto-stretch.service'
import {LoadingContainerComponent} from '../reusable/loading-container/loading-container.component'
import {LocationNavContentComponent} from './top-navigation/location-nav-content/location-nav-content.component'
import {LocationPillConfig, OrganizationPillConfig, PlatformPillConfig} from './top-navigation/navigation-scope.model'
import {
  OrganizationNavContentComponent
} from './top-navigation/organization-nav-content/organization-nav-content.component'
import {ScopePillComponent} from './top-navigation/scope-pill/scope-pill.component'
import {
  UserAccountNavContentComponent
} from './top-navigation/user-account-nav-content/user-account-nav-content.component'

@Component({
  selector: 'esr-welcome',
  templateUrl: 'welcome.component.html',
  styleUrls: ['welcome.component.scss'],
  providers: [NgxResizeObserverModule],
  imports: [
    RouterOutlet,
    ButtonDirective,
    Drawer,
    FormsModule,
    Tooltip,
    NgxResizeObserverModule,
    NgOptimizedImage,
    Splitter,
    ScopePillComponent,
    OrganizationNavContentComponent,
    LocationNavContentComponent,
    UserAccountNavContentComponent,
    NgClass,
    AsyncPipe,
    LoadingContainerComponent,
    AutoStretchDirective
  ]
})
export class WelcomeComponent implements OnInit {
  private readonly authenticationService = inject(AuthenticationService)
  readonly sessionContextService = inject(SessionContextService)
  readonly screenSizeService = inject(ScreenSizeService)
  private readonly autoStretchService = inject(AutoStretchService)
  private readonly userContextService = inject(UserContextService)
  private readonly router = inject(Router)

  readonly darkMode = model(false)
  readonly fullScreen = signal(false)
  readonly mobileMenuOpen = signal(false)

  readonly isAuthenticating = this.authenticationService.isAuthenticating
  readonly isLoggedIn = this.authenticationService.isLoggedIn
  readonly isPlatformAdmin = this.userContextService.isPlatformAdmin
  readonly PlatformPillConfig = PlatformPillConfig
  readonly OrganizationPillConfig = OrganizationPillConfig
  readonly LocationPillConfig = LocationPillConfig


  ngOnInit() {
    this.onResize()
  }


  setFullScreen(isFullScreen: boolean): void {
    this.fullScreen.set(isFullScreen)
    this.onResize()
  }

  protected onResize() {
    this.autoStretchService.triggerStretch()
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((isOpen) => !isOpen)
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false)
  }

  navigateFromMobileMenu(url: string): void {
    this.closeMobileMenu()
    this.router.navigateByUrl(url).then()
  }

}
