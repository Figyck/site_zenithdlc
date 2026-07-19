import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 })
  }

  const body = await request.json()
  const { ids } = body

  if (!Array.isArray(ids)) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "ids array is required" } }, { status: 422 })
  }

  await prisma.$transaction(ids.map((id, index) => prisma.dashboardItem.update({ where: { id }, data: { order: index } })))

  return NextResponse.json({ success: true, message: "Order updated" })
}
