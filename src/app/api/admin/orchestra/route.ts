import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

const iconOptions = ["Circle", "User", "Shield", "Users", "FileText", "LayoutDashboard", "Activity", "Settings", "Lock", "Bell", "BookOpen", "HelpCircle"] as const

export async function GET() {
  const session = await auth()
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 })
  }

  const items = await prisma.dashboardItem.findMany({ orderBy: { order: "asc" } })
  return NextResponse.json({ success: true, data: items })
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 })
  }

  const body = await request.json()
  const { title, href, icon, hasSeparator, allowedRoles } = body

  if (!title || !href) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Title and href are required" } }, { status: 422 })
  }

  const existing = await prisma.dashboardItem.findUnique({ where: { href } })
  if (existing) {
    return NextResponse.json({ success: false, error: { code: "CONFLICT", message: "An item with this href already exists" } }, { status: 409 })
  }

  const count = await prisma.dashboardItem.count()
  const item = await prisma.dashboardItem.create({
    data: {
      title,
      href,
      icon: icon || "Circle",
      section: "main",
      order: count,
      hasSeparator: hasSeparator || false,
      allowedRoles: allowedRoles || [],
    },
  })

  return NextResponse.json({ success: true, data: item }, { status: 201 })
}

export async function PATCH(request: NextRequest) {
  const session = await auth()
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 })
  }

  const body = await request.json()
  const { id, ...data } = body
  if (!id) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "id is required" } }, { status: 422 })
  }

  const item = await prisma.dashboardItem.update({ where: { id }, data })
  return NextResponse.json({ success: true, data: item })
}

export async function DELETE(request: NextRequest) {
  const session = await auth()
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  if (!id) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "id is required" } }, { status: 422 })
  }

  await prisma.dashboardItem.delete({ where: { id } })
  return NextResponse.json({ success: true, message: "Item deleted" })
}
