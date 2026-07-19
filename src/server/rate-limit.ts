import { prisma } from "@/lib/prisma"
import { config } from "@/config"

interface RateLimitConfig {
  window: number
  max: number
}

const ipAttempts = new Map<string, { count: number; resetAt: number }>()
const ipLocks = new Map<string, { lockedUntil: number; attempts: number }>()

setInterval(() => {
  const now = Date.now()
  for (const [key, value] of ipAttempts) {
    if (value.resetAt < now) ipAttempts.delete(key)
  }
  for (const [key, value] of ipLocks) {
    if (value.lockedUntil < now) ipLocks.delete(key)
  }
}, 60_000)

export async function checkRateLimit(
  identifier: string,
  configKey: keyof typeof config.rateLimit
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const cfg = config.rateLimit[configKey]
  return checkRateLimitWithConfig(identifier, cfg)
}

export async function checkRateLimitWithConfig(
  identifier: string,
  cfg: RateLimitConfig
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const now = Date.now()

  const lock = ipLocks.get(identifier)
  if (lock && lock.lockedUntil > now) {
    return { allowed: false, remaining: 0, resetAt: lock.lockedUntil }
  }
  if (lock) {
    ipLocks.delete(identifier)
  }

  let attempt = ipAttempts.get(identifier)
  if (!attempt || attempt.resetAt < now) {
    attempt = { count: 0, resetAt: now + cfg.window * 1000 }
    ipAttempts.set(identifier, attempt)
  }

  attempt.count++

  if (attempt.count > cfg.max) {
    const lockDuration = config.bruteForce.lockoutDuration * 1000
    ipLocks.set(identifier, { lockedUntil: now + lockDuration, attempts: attempt.count })
    ipAttempts.delete(identifier)
    return { allowed: false, remaining: 0, resetAt: now + lockDuration }
  }

  return {
    allowed: attempt.count <= cfg.max,
    remaining: Math.max(0, cfg.max - attempt.count),
    resetAt: attempt.resetAt,
  }
}

export async function recordLoginAttempt(params: {
  email: string
  userId?: string | null
  ipAddress?: string | null
  userAgent?: string | null
  success: boolean
  failReason?: string | null
}) {
  try {
    await prisma.loginAttempt.create({
      data: {
        email: params.email,
        userId: params.userId ?? null,
        ipAddress: params.ipAddress ?? null,
        userAgent: params.userAgent ?? null,
        success: params.success,
        failReason: params.failReason ?? null,
      },
    })
  } catch (error) {
    console.error("Failed to record login attempt:", error)
  }

  if (!params.success) {
    const lock = ipLocks.get(params.ipAddress ?? params.email)
    if (!lock) {
      const bfConfig = config.bruteForce
      const now = Date.now()
      ipLocks.set(params.ipAddress ?? params.email, {
        lockedUntil: now + bfConfig.lockoutDuration * 1000,
        attempts: 1,
      })
    }
  }
}

export async function checkBruteForce(email: string, ipAddress?: string | null): Promise<boolean> {
  const windowStart = new Date(Date.now() - config.bruteForce.lockoutDuration * 1000)

  const recentAttempts = await prisma.loginAttempt.count({
    where: {
      OR: [
        { email },
        ...(ipAddress ? [{ ipAddress }] : []),
      ],
      createdAt: { gte: windowStart },
      success: false,
    },
  })

  return recentAttempts < config.bruteForce.maxAttempts
}

export function ipRateLimit() {
  return checkRateLimit
}
