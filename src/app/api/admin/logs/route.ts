import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getAuditLogs } from "@/server/audit"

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
    const pageSize = parseInt(searchParams.get("pageSize") || "20")
    const action = searchParams.get("action") || undefined
    const userId = searchParams.get("userId") || undefined

    const result = await getAuditLogs({ page, pageSize, action, userId })

    return NextResponse.json({
      success: true,
      data: result.logs,
      pagination: result.pagination,
    })
  } catch (error) {
    console.error("Admin logs fetch error:", error)
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Failed to fetch logs" } },
      { status: 500 }
    )
  }
}
