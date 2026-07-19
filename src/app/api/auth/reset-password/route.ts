import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { config } from "@/config"
import { generateToken } from "@/lib/utils"
import { createAuditLog } from "@/server/audit"
import { checkRateLimit } from "@/server/rate-limit"
import { sendEmail, createPasswordResetEmail } from "@/server/email"

const requestResetSchema = z.object({
  email: z.string().email(),
})

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z
    .string()
    .min(6)
    .max(128),
})

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown"
  const userAgent = request.headers.get("user-agent") || "unknown"

  try {
    const body = await request.json()

    if (body.token) {
      return await handleResetPassword(body, ip, userAgent)
    }

    return await handleRequestReset(body, ip, userAgent)
  } catch (error) {
    console.error("Password reset error:", error)
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" },
      },
      { status: 500 }
    )
  }
}

async function handleRequestReset(body: unknown, ip: string, userAgent: string) {
  const rateCheck = await checkRateLimit(`reset:${ip}`, "passwordReset")
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { success: false, error: { code: "RATE_LIMIT", message: "Too many requests" } },
      { status: 429 }
    )
  }

  const parsed = requestResetSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid email" } },
      { status: 422 }
    )
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
    select: { id: true, email: true, name: true },
  })

  if (user) {
    const token = generateToken(48)
    const expires = new Date(Date.now() + config.auth.passwordResetTokenExpiry * 1000)

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expires,
      },
    })

    await sendEmail({
      to: user.email,
      subject: "Password Reset",
      html: createPasswordResetEmail(token),
    })

    await createAuditLog({
      userId: user.id,
      action: "PASSWORD_RESET_REQUESTED",
      ipAddress: ip,
      userAgent,
    })
  }

  return NextResponse.json({
    success: true,
    message: "If the email exists, a reset link has been sent",
  })
}

async function handleResetPassword(body: unknown, ip: string, userAgent: string) {
  const parsed = resetPasswordSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid data" } },
      { status: 422 }
    )
  }

  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { token: parsed.data.token },
    include: { user: { select: { id: true, email: true } } },
  })

  if (!resetToken || resetToken.usedAt || resetToken.expires < new Date()) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "Invalid or expired token" } },
      { status: 400 }
    )
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, config.security.bcryptRounds)

  await prisma.$transaction([
    prisma.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() },
    }),
    prisma.session.deleteMany({
      where: { userId: resetToken.userId },
    }),
  ])

  await createAuditLog({
    userId: resetToken.userId,
    action: "PASSWORD_RESET_COMPLETED",
    ipAddress: ip,
    userAgent,
  })

  return NextResponse.json({
    success: true,
    message: "Password has been reset successfully",
  })
}
