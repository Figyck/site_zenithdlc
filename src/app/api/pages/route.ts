import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  const pages = await prisma.page.findMany({
    where: { isPublished: true },
    orderBy: { order: "asc" },
    select: { id: true, title: true, slug: true },
  })
  return NextResponse.json({ success: true, data: pages })
}
