import {HttpErrorResponse} from '@angular/common/http'
import {TestBed} from '@angular/core/testing'
import {Router} from '@angular/router'
import {of} from 'rxjs'
import {AuthenticationService} from '../../../api/platform-level/authentication/authentication.service'
import {LibertyGoogleAuthService} from '../../../utils/services/auth/liberty-google-auth.service'
import {SessionReauthenticationService} from '../../../utils/services/auth/session-reauthentication.service'
import {UserContextService} from '../../../utils/services/auth/user-context.service'
import {SessionExpiredDialogComponent} from './session-expired-dialog.component'

describe('SessionExpiredDialogComponent', () => {
  let googleAuthService: {initialize: jest.Mock}
  let authenticationService: {logInWithGoogle: jest.Mock; replaceLoginResponse: jest.Mock}
  let userContextService: {signOut: jest.Mock}
  let router: {navigate: jest.Mock}
  let sessionReauthenticationService: SessionReauthenticationService

  const createComponent = () => TestBed.runInInjectionContext(() => new SessionExpiredDialogComponent())

  beforeEach(() => {
    googleAuthService = {initialize: jest.fn().mockResolvedValue(undefined)}
    authenticationService = {
      logInWithGoogle: jest.fn(),
      replaceLoginResponse: jest.fn()
    }
    userContextService = {signOut: jest.fn()}
    router = {navigate: jest.fn().mockResolvedValue(true)}

    TestBed.configureTestingModule({
      providers: [
        {provide: LibertyGoogleAuthService, useValue: googleAuthService},
        {provide: AuthenticationService, useValue: authenticationService},
        {provide: UserContextService, useValue: userContextService},
        {provide: Router, useValue: router}
      ]
    })
    sessionReauthenticationService = TestBed.inject(SessionReauthenticationService)
  })

  it('replaces the stored login and completes the waiting requests on success', () => {
    const component = createComponent()
    sessionReauthenticationService.requestSignIn(() => of(true)).subscribe()
    component.showGoogleButton()
    const onCredential = googleAuthService.initialize.mock.lastCall![1] as (credential: string) => void

    onCredential('google-credential')

    const callbacks = authenticationService.logInWithGoogle.mock.lastCall![1] as {onSuccess: (loginResponse: unknown) => void}
    expect(authenticationService.logInWithGoogle).toHaveBeenCalledTimes(1)
    expect(authenticationService.logInWithGoogle).toHaveBeenCalledWith('google-credential', expect.any(Object))
    const loginResponse = {sessionToken: 'new-token'}
    callbacks.onSuccess(loginResponse)
    expect(authenticationService.replaceLoginResponse).toHaveBeenCalledTimes(1)
    expect(authenticationService.replaceLoginResponse).toHaveBeenCalledWith(loginResponse as never)
    expect(sessionReauthenticationService.awaitingSignIn()).toBe(false)
  })

  it('shows the failure and keeps the prompt open when sign-in fails', () => {
    const component = createComponent()
    sessionReauthenticationService.requestSignIn(() => of(true)).subscribe()
    component.showGoogleButton()
    const onCredential = googleAuthService.initialize.mock.lastCall![1] as (credential: string) => void

    onCredential('google-credential')

    const callbacks = authenticationService.logInWithGoogle.mock.lastCall![1] as {onFail: (error: HttpErrorResponse) => void}
    callbacks.onFail(new HttpErrorResponse({status: 401}))
    expect(component.errorMessage()).toBeTruthy()
    expect(sessionReauthenticationService.awaitingSignIn()).toBe(true)
  })

  it('cancels the waiting requests, signs out and goes to the logged-out page on log out', () => {
    const component = createComponent()
    let cancelled = false
    sessionReauthenticationService.requestSignIn(() => of(true)).subscribe({error: () => cancelled = true})

    component.logOut()

    expect(cancelled).toBe(true)
    expect(userContextService.signOut).toHaveBeenCalledTimes(1)
    expect(router.navigate).toHaveBeenCalledTimes(1)
  })
})
