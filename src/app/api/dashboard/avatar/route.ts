import { NextRequest, NextResponse } from "next/server"
import { writeFile, mkdir } from "fs/promises"
import path from "path"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { config } from "@/config"

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Not authenticated" } }, { status: 401 })
  }

  const formData = await request.formData()
  const file = formData.get("avatar") as File | null
  if (!file) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "No file provided" } }, { status: 422 })
  }

  if (!(config.upload.allowedImageTypes as readonly string[]).includes(file.type)) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid file type" } }, { status: 422 })
  }

  if (file.size > config.upload.maxFileSize) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "File too large" } }, { status: 422 })
  }

  const ext = file.name.split(".").pop() || "jpg"
  const filename = `${session.user.id}-${Date.now()}.${ext}`
  const uploadDir = path.join(process.cwd(), "public", "uploads", "avatars")
  const buffer = Buffer.from(await file.arrayBuffer())

  await mkdir(uploadDir, { recursive: true })
  await writeFile(path.join(uploadDir, filename), buffer)

  const avatarUrl = `/uploads/avatars/${filename}`

  await prisma.user.update({
    where: { id: session.user.id },
    data: { image: avatarUrl },
  })

  return NextResponse.json({ success: true, data: { image: avatarUrl } })
}
