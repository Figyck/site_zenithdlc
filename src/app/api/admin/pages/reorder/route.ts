import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

const reorderSchema = z.object({
  ids: z.array(z.string()),
})

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 })
  }

  const body = await request.json()
  const parsed = reorderSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid data" } }, { status: 422 })
  }

  await Promise.all(
    parsed.data.ids.map((id, index) =>
      prisma.page.update({ where: { id }, data: { order: index } })
    )
  )

  return NextResponse.json({ success: true, message: "Reordered" })
}
