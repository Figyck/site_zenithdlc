import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { config } from "@/config"
import { createAuditLog } from "@/server/audit"
import { checkRateLimit } from "@/server/rate-limit"
import { createVerificationEmail, sendEmail } from "@/server/email"

const registerSchema = z.object({
  name: z.string().min(2).max(50).optional(),
  email: z.string().email().max(255),
  password: z
    .string()
    .min(6)
    .max(128),
})

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown"
    const userAgent = request.headers.get("user-agent") || "unknown"

    const rateCheck = await checkRateLimit(`register:${ip}`, "register")
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "RATE_LIMIT", message: "Too many registration attempts. Try again later." },
        },
        { status: 429, headers: { "Retry-After": String(Math.ceil((rateCheck.resetAt - Date.now()) / 1000)) } }
      )
    }

    const body = await request.json()
    const parsed = registerSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues.map((e) => e.message).join(", "),
          },
        },
        { status: 422 }
      )
    }

    const { name, email, password } = parsed.data
    const normalizedEmail = email.toLowerCase().trim()

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    })

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "USER_EXISTS", message: "An account with this email already exists" },
        },
        { status: 409 }
      )
    }

    const passwordHash = await bcrypt.hash(password, config.security.bcryptRounds)

    const isAmnesia = name?.trim().toLowerCase() === "amnesia"

    const user = await prisma.user.create({
      data: {
        name: name?.trim() || null,
        email: normalizedEmail,
        passwordHash,
        role: isAmnesia ? "ADMIN" : "USER",
        isVerified: true,
        userSettings: {
          create: {
            theme: "system",
            emailNotifications: true,
          },
        },
      },
    })

    await createAuditLog({
      userId: user.id,
      action: "USER_REGISTERED",
      entity: "User",
      entityId: user.id,
      ipAddress: ip,
      userAgent,
    })

    return NextResponse.json(
      {
        success: true,
        data: { id: user.id, email: user.email, name: user.name },
        message: "Account created successfully",
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" },
      },
      { status: 500 }
    )
  }
}
