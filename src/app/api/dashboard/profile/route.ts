import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { config } from "@/config"
import { createAuditLog } from "@/server/audit"
import { checkRateLimit } from "@/server/rate-limit"

const updateProfileSchema = z.object({
  name: z.string().min(2).max(50).optional(),
})

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6).max(128),
})

const updateSettingsSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).optional(),
  emailNotifications: z.boolean().optional(),
  locale: z.string().min(2).max(5).optional(),
})

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Not authenticated" } },
        { status: 401 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        userSettings: true,
      },
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "User not found" } },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image,
        role: user.role,
        isVerified: user.isVerified,
        isActive: user.isActive,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
        settings: user.userSettings
          ? {
              theme: user.userSettings.theme,
              emailNotifications: user.userSettings.emailNotifications,
              twoFactorEnabled: user.userSettings.twoFactorEnabled,
              locale: user.userSettings.locale,
            }
          : null,
      },
    })
  } catch (error) {
    console.error("Profile fetch error:", error)
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Failed to fetch profile" } },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Not authenticated" } },
        { status: 401 }
      )
    }

    const ip = request.headers.get("x-forwarded-for") || "unknown"
    const userAgent = request.headers.get("user-agent") || "unknown"
    const body = await request.json()
    const contentType = request.headers.get("content-type") || ""

    if (contentType.includes("multipart/form-data")) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_REQUEST", message: "Use JSON body" } },
        { status: 400 }
      )
    }

    if (body.currentPassword) {
      return await handleChangePassword(body, session.user.id, ip, userAgent)
    }

    if (body.theme || body.emailNotifications !== undefined || body.locale) {
      return await handleUpdateSettings(body, session.user.id)
    }

    return await handleUpdateProfile(body, session.user.id, ip, userAgent)
  } catch (error) {
    console.error("Profile update error:", error)
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Failed to update profile" } },
      { status: 500 }
    )
  }
}

async function handleUpdateProfile(body: unknown, userId: string, ip: string, userAgent: string) {
  const parsed = updateProfileSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid data" } },
      { status: 422 }
    )
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { name: parsed.data.name?.trim() || null },
    select: { id: true, name: true, email: true },
  })

  await createAuditLog({
    userId,
    action: "PROFILE_UPDATED",
    entity: "User",
    entityId: userId,
    ipAddress: ip,
    userAgent,
  })

  return NextResponse.json({
    success: true,
    data: updated,
    message: "Profile updated",
  })
}

async function handleChangePassword(body: unknown, userId: string, ip: string, userAgent: string) {
  const rateCheck = await checkRateLimit(`password:${userId}`, "api")
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { success: false, error: { code: "RATE_LIMIT", message: "Too many attempts" } },
      { status: 429 }
    )
  }

  const parsed = changePasswordSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid data" } },
      { status: 422 }
    )
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  })

  if (!user?.passwordHash) {
    return NextResponse.json(
      { success: false, error: { code: "NO_PASSWORD", message: "No password set" } },
      { status: 400 }
    )
  }

  const isValid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash)
  if (!isValid) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_PASSWORD", message: "Current password is incorrect" } },
      { status: 400 }
    )
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, config.security.bcryptRounds)

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  })

  await createAuditLog({
    userId,
    action: "PASSWORD_CHANGED",
    entity: "User",
    entityId: userId,
    ipAddress: ip,
    userAgent,
  })

  return NextResponse.json({
    success: true,
    message: "Password changed successfully",
  })
}

async function handleUpdateSettings(body: unknown, userId: string) {
  const parsed = updateSettingsSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid data" } },
      { status: 422 }
    )
  }

  const updateData: Record<string, unknown> = {}
  if (parsed.data.theme) updateData.theme = parsed.data.theme
  if (parsed.data.emailNotifications !== undefined) updateData.emailNotifications = parsed.data.emailNotifications
  if (parsed.data.locale) updateData.locale = parsed.data.locale

  const settings = await prisma.userSetting.upsert({
    where: { userId },
    create: { userId, ...updateData } as any,
    update: updateData as any,
  })

  return NextResponse.json({
    success: true,
    data: settings,
    message: "Settings updated",
  })
}
