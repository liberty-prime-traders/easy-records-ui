import {HttpClient} from '@angular/common/http'
import {DOCUMENT} from '@angular/common'
import {effect, inject, Injectable} from '@angular/core'
import {SessionReauthenticationService} from './session-reauthentication.service'
import {UserContextService} from './user-context.service'
import {expiresAtEpochSeconds} from './jwt-expiry'

const RENEW_BEFORE_EXPIRY_SECONDS = 5 * 60
const ACTIVE_WITHIN_MS = 15 * 60 * 1000
const RENEWAL_PATH = '/secured/liberty-permissions'
const ACTIVITY_EVENTS = ['pointerdown', 'keydown']

// Renews the session token shortly before it expires, but only for a user who has been active recently.
// The server renews on any secured request past half its lifetime; once the absolute session cap is reached it stops,
// and the renewed token then has the same expiry, which is the signal to ask for a fresh Google sign-in.
@Injectable({providedIn: 'root'})
export class SessionRenewalService {
  private readonly document = inject(DOCUMENT)
  private readonly httpClient = inject(HttpClient)
  private readonly userContextService = inject(UserContextService)
  private readonly sessionReauthenticationService = inject(SessionReauthenticationService)

  private lastActivityEpochMs = Date.now()
  private renewalInFlight = false
  private timer: ReturnType<typeof setTimeout> | null = null

  constructor() {
    ACTIVITY_EVENTS.forEach(eventName =>
      this.document.addEventListener(eventName, () => this.recordActivity(), {passive: true})
    )
    effect(() => this.scheduleFor(this.userContextService.token()))
  }

  private recordActivity(): void {
    this.lastActivityEpochMs = Date.now()
    const expiresAt = expiresAtEpochSeconds(this.userContextService.token())
    if (expiresAt !== null && expiresAt - Date.now() / 1000 <= RENEW_BEFORE_EXPIRY_SECONDS) {
      this.renewIfDue()
    }
  }

  private scheduleFor(token: string): void {
    this.clearTimer()
    const expiresAt = expiresAtEpochSeconds(token)
    if (expiresAt === null) {
      return
    }
    const delayMs = Math.max(0, (expiresAt - RENEW_BEFORE_EXPIRY_SECONDS) * 1000 - Date.now())
    this.timer = setTimeout(() => this.renewIfDue(), delayMs)
  }

  private renewIfDue(): void {
    const token = this.userContextService.token()
    const expiresAt = expiresAtEpochSeconds(token)
    if (expiresAt === null || this.renewalInFlight) {
      return
    }
    const secondsLeft = expiresAt - Date.now() / 1000
    if (secondsLeft <= 0) {
      return
    }
    if (secondsLeft > RENEW_BEFORE_EXPIRY_SECONDS) {
      this.scheduleFor(token)
      return
    }
    if (Date.now() - this.lastActivityEpochMs > ACTIVE_WITHIN_MS) {
      return
    }
    this.renewalInFlight = true
    this.httpClient.get(RENEWAL_PATH).subscribe({
      error: () => {
        this.renewalInFlight = false
      },
      complete: () => {
        this.renewalInFlight = false
        this.askForSignInIfNotExtended(expiresAt)
      }
    })
  }

  private askForSignInIfNotExtended(previousExpiresAt: number): void {
    const renewedExpiresAt = expiresAtEpochSeconds(this.userContextService.token())
    if (renewedExpiresAt === null || renewedExpiresAt <= previousExpiresAt) {
      this.sessionReauthenticationService.beginSignIn()
    }
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }
}
