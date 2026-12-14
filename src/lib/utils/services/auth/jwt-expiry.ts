// Reads the `exp` claim only. The server stays the authority on signatures, so a token that cannot be read is treated as unknown, not expired.
export function expiresAtEpochSeconds(token: string | null | undefined): number | null {
  const payloadSegment = token?.split('.')[1]
  if (!payloadSegment) {
    return null
  }
  try {
    const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/')
    const claims = JSON.parse(atob(base64))
    return typeof claims.exp === 'number' ? claims.exp : null
  } catch {
    return null
  }
}

export function isJwtExpired(token: string | null | undefined, skewSeconds = 0, nowEpochMs = Date.now()): boolean {
  const expiresAt = expiresAtEpochSeconds(token)
  return expiresAt !== null && nowEpochMs / 1000 >= expiresAt - skewSeconds
}
