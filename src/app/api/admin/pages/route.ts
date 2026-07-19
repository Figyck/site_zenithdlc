import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

const userRoles = ["USER", "MODERATOR", "MANAGER", "SUPPORT", "ADMIN"] as const

const createPageSchema = z.object({
  title: z.string().min(1).max(100),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  content: z.string().optional(),
  isPublished: z.boolean().optional(),
  order: z.number().optional(),
  allowedRoles: z.array(z.enum(userRoles)).optional(),
})

const updatePageSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/).optional(),
  content: z.string().optional(),
  isPublished: z.boolean().optional(),
  order: z.number().optional(),
  allowedRoles: z.array(z.enum(userRoles)).optional(),
})

async function checkAdmin() {
  const session = await auth()
  if (!session?.user || session.user.role !== "ADMIN") {
    return false
  }
  return true
}

export async function GET() {
  if (!(await checkAdmin())) {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 })
  }

  const pages = await prisma.page.findMany({ orderBy: { order: "asc" } })
  return NextResponse.json({ success: true, data: pages })
}

export async function POST(request: NextRequest) {
  if (!(await checkAdmin())) {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 })
  }

  const body = await request.json()
  const parsed = createPageSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid data" } }, { status: 422 })
  }

  const existing = await prisma.page.findUnique({ where: { slug: parsed.data.slug } })
  if (existing) {
    return NextResponse.json({ success: false, error: { code: "CONFLICT", message: "A page with this slug already exists" } }, { status: 409 })
  }

  const page = await prisma.page.create({ data: parsed.data as any })
  return NextResponse.json({ success: true, data: page }, { status: 201 })
}

export async function PATCH(request: NextRequest) {
  if (!(await checkAdmin())) {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 })
  }

  const body = await request.json()
  const { id, ...data } = body
  if (!id) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "id is required" } }, { status: 422 })
  }

  const parsed = updatePageSchema.safeParse(data)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid data" } }, { status: 422 })
  }

  if (parsed.data.slug) {
    const existing = await prisma.page.findUnique({ where: { slug: parsed.data.slug } })
    if (existing && existing.id !== id) {
      return NextResponse.json({ success: false, error: { code: "CONFLICT", message: "A page with this slug already exists" } }, { status: 409 })
    }
  }

  const page = await prisma.page.update({ where: { id }, data: parsed.data as any })
  return NextResponse.json({ success: true, data: page })
}

export async function DELETE(request: NextRequest) {
  if (!(await checkAdmin())) {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  if (!id) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "id is required" } }, { status: 422 })
  }

  await prisma.page.delete({ where: { id } })
  return NextResponse.json({ success: true, message: "Page deleted" })
}
