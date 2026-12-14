import {expiresAtEpochSeconds, isJwtExpired} from './jwt-expiry'

describe('jwt-expiry', () => {
  const jwtWithClaims = (claims: object): string =>
    `header.${btoa(JSON.stringify(claims))}.signature`

  describe('expiresAtEpochSeconds', () => {
    it('reads the exp claim', () => {
      expect(expiresAtEpochSeconds(jwtWithClaims({exp: 1_700_000_000}))).toBe(1_700_000_000)
    })

    it('reads claims written with base64url characters', () => {
      const payload = btoa(JSON.stringify({exp: 1_700_000_000, sub: '???>>>'}))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '')
      expect(expiresAtEpochSeconds(`header.${payload}.signature`)).toBe(1_700_000_000)
    })

    it('returns null when the token has no readable exp', () => {
      expect(expiresAtEpochSeconds(jwtWithClaims({sub: 'user'}))).toBeNull()
      expect(expiresAtEpochSeconds('token')).toBeNull()
      expect(expiresAtEpochSeconds('')).toBeNull()
      expect(expiresAtEpochSeconds(null)).toBeNull()
    })
  })

  describe('isJwtExpired', () => {
    const exp = 1_700_000_000
    const at = (epochSeconds: number) => epochSeconds * 1000

    it('is expired once the current time reaches exp', () => {
      expect(isJwtExpired(jwtWithClaims({exp}), 0, at(exp))).toBe(true)
      expect(isJwtExpired(jwtWithClaims({exp}), 0, at(exp - 1))).toBe(false)
    })

    it('treats the skew as already expired', () => {
      expect(isJwtExpired(jwtWithClaims({exp}), 30, at(exp - 30))).toBe(true)
      expect(isJwtExpired(jwtWithClaims({exp}), 30, at(exp - 31))).toBe(false)
    })

    it('does not treat an unreadable token as expired', () => {
      expect(isJwtExpired('token', 30, at(exp))).toBe(false)
    })
  })
})
