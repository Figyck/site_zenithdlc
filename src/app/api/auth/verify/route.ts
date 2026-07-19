import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { createAuditLog } from "@/server/audit"

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json()

    if (!token) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Token is required" } },
        { status: 422 }
      )
    }

    const verificationToken = await prisma.emailVerificationToken.findUnique({
      where: { token },
      include: { user: { select: { id: true, email: true, isVerified: true } } },
    })

    if (!verificationToken) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_TOKEN", message: "Invalid verification token" } },
        { status: 400 }
      )
    }

    if (verificationToken.usedAt) {
      return NextResponse.json(
        { success: false, error: { code: "TOKEN_USED", message: "Token already used" } },
        { status: 400 }
      )
    }

    if (verificationToken.expires < new Date()) {
      return NextResponse.json(
        { success: false, error: { code: "TOKEN_EXPIRED", message: "Token has expired" } },
        { status: 400 }
      )
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: verificationToken.userId },
        data: { isVerified: true, emailVerified: new Date() },
      }),
      prisma.emailVerificationToken.update({
        where: { id: verificationToken.id },
        data: { usedAt: new Date() },
      }),
    ])

    await createAuditLog({
      userId: verificationToken.userId,
      action: "EMAIL_VERIFIED",
      entity: "User",
      entityId: verificationToken.userId,
    })

    return NextResponse.json({
      success: true,
      message: "Email verified successfully",
    })
  } catch (error) {
    console.error("Email verification error:", error)
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Verification failed" } },
      { status: 500 }
    )
  }
}
