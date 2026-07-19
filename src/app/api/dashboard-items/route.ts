import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

export async function GET() {
  const session = await auth()
  const userRole = session?.user?.role

  const items = await prisma.dashboardItem.findMany({ orderBy: { order: "asc" } })

  const filtered = items.filter((item) => {
    if (!item.allowedRoles || item.allowedRoles.length === 0) return true
    if (!userRole) return false
    return item.allowedRoles.includes(userRole)
  })

  return NextResponse.json({ success: true, data: filtered })
}
