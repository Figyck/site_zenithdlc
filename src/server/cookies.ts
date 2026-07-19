export function getCookieOptions() {
  const isProduction = process.env.NODE_ENV === "production"

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax" as const,
    path: "/",
  }
}

export function getSessionCookieOptions(maxAge?: number) {
  const base = getCookieOptions()
  return {
    ...base,
    maxAge: maxAge ?? 30 * 24 * 60 * 60,
  }
}
