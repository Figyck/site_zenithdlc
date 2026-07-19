export const config = {
  app: {
    name: process.env.NEXT_PUBLIC_APP_NAME || "ZNTHControl",
    url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  },
  auth: {
    secret: process.env.AUTH_SECRET || "",
    jwtSecret: process.env.JWT_SECRET || "",
    sessionMaxAge: 30 * 24 * 60 * 60,
    verificationTokenExpiry: 24 * 60 * 60,
    passwordResetTokenExpiry: 60 * 60,
  },
  rateLimit: {
    register: { window: 900, max: 5 },
    login: { window: 900, max: 10 },
    passwordReset: { window: 900, max: 3 },
    api: { window: 60, max: 60 },
  },
  bruteForce: {
    maxAttempts: 5,
    lockoutDuration: 15 * 60,
  },
  pagination: {
    defaultPageSize: 10,
    maxPageSize: 100,
  },
  upload: {
    maxFileSize: 5 * 1024 * 1024,
    allowedImageTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  },
  security: {
    bcryptRounds: 12,
    contentSecurityPolicy: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "connect-src 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  },
} as const

export type Config = typeof config
