import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { createAuditLog } from "@/server/audit"
import type { UserRole } from "@prisma/client"

const updateStatusSchema = z.object({
  userId: z.string(),
  isActive: z.boolean(),
  banReason: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, error: { code: "FORBIDDEN", message: "Admin access required" } },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get("page") || "1")
    const pageSize = parseInt(searchParams.get("pageSize") || "10")
    const search = searchParams.get("search") || ""
    const role = searchParams.get("role") || ""
    const status = searchParams.get("status") || ""

    const where: Record<string, unknown> = {}

    if (search) {
      where.OR = [
        { email: { contains: search, mode: "insensitive" } },
        { name: { contains: search, mode: "insensitive" } },
        ...(isNaN(Number(search)) ? [] : [{ uid: Number(search) }]),
      ]
    }

    if (role) {
      where.role = role
    }

    if (status === "active") {
      where.isActive = true
    } else if (status === "banned") {
      where.isActive = false
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: where as any,
        select: {
          id: true,
          uid: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          isVerified: true,
          createdAt: true,
          lastLoginAt: true,
          bannedAt: true,
          banReason: true,
          image: true,
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.user.count({ where: where as any }),
    ])

    return NextResponse.json({
      success: true,
      data: users,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  } catch (error) {
    console.error("Admin users fetch error:", error)
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Failed to fetch users" } },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, error: { code: "FORBIDDEN", message: "Admin access required" } },
        { status: 403 }
      )
    }

    const body = await request.json()

    if (body.role || body.name !== undefined || body.email !== undefined) {
      return await handleUpdateUser(body, session.user.id)
    }

    return await handleUpdateStatus(body, session.user.id)
  } catch (error) {
    console.error("Admin user update error:", error)
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Failed to update user" } },
      { status: 500 }
    )
  }
}

async function handleUpdateUser(body: Record<string, unknown>, adminId: string) {
  const { userId, name, email, role } = body

  if (!userId || typeof userId !== "string") {
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR", message: "userId is required" } },
      { status: 422 }
    )
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, role: true },
  })

  if (!targetUser) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "User not found" } },
      { status: 404 }
    )
  }

  if (role && userId === adminId) {
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "Cannot change your own role" } },
      { status: 403 }
    )
  }

  const data: Record<string, unknown> = {}

  if (name !== undefined) data.name = name
  if (email !== undefined) data.email = email
  if (role) data.role = role as UserRole

  const updated = await prisma.user.update({
    where: { id: userId },
    data,
    select: { id: true, email: true, name: true, role: true },
  })

  if (role && role !== targetUser.role) {
    await createAuditLog({
      userId: adminId,
      action: "USER_ROLE_CHANGED",
      entity: "User",
      entityId: targetUser.id,
      metadata: { from: targetUser.role, to: role },
    })
  }

  return NextResponse.json({
    success: true,
    data: updated,
    message: "User updated successfully",
  })
}

async function handleUpdateStatus(body: unknown, adminId: string) {
  const parsed = updateStatusSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid data" } },
      { status: 422 }
    )
  }

  if (parsed.data.userId === adminId) {
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "Cannot ban yourself" } },
      { status: 403 }
    )
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: parsed.data.userId },
    select: { id: true, email: true },
  })

  if (!targetUser) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "User not found" } },
      { status: 404 }
    )
  }

  const updateData: Record<string, unknown> = {
    isActive: parsed.data.isActive,
    bannedAt: parsed.data.isActive ? null : new Date(),
    banReason: parsed.data.isActive ? null : (parsed.data.banReason || null),
  }

  if (!parsed.data.isActive) {
    await prisma.session.updateMany({
      where: { userId: targetUser.id, isActive: true },
      data: { isActive: false },
    })
  }

  const updated = await prisma.user.update({
    where: { id: targetUser.id },
    data: updateData as any,
    select: { id: true, email: true, isActive: true },
  })

  await createAuditLog({
    userId: adminId,
    action: parsed.data.isActive ? "USER_UNBANNED" : "USER_BANNED",
    entity: "User",
    entityId: targetUser.id,
    metadata: { target: targetUser.email, reason: parsed.data.banReason || null },
  })

  return NextResponse.json({
    success: true,
    data: updated,
    message: parsed.data.isActive ? "User activated" : "User banned",
  })
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, error: { code: "FORBIDDEN", message: "Admin access required" } },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "userId is required" } },
        { status: 422 }
      )
    }

    if (userId === session.user.id) {
      return NextResponse.json(
        { success: false, error: { code: "FORBIDDEN", message: "Cannot delete yourself" } },
        { status: 403 }
      )
    }

    await prisma.user.delete({ where: { id: userId } })

    await createAuditLog({
      userId: session.user.id,
      action: "USER_DELETED",
      entity: "User",
      entityId: userId,
    })

    return NextResponse.json({
      success: true,
      message: "User deleted successfully",
    })
  } catch (error) {
    console.error("Admin user delete error:", error)
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Failed to delete user" } },
      { status: 500 }
    )
  }
}
