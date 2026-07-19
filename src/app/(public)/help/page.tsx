import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { notFound } from "next/navigation"
import { HelpContent } from "./help-content"

interface HelpData {
  groups: { name: string; color: string; cards: { title: string; description: string }[] }[]
}

export default async function HelpPage() {
  const session = await auth()
  const page = await prisma.page.findUnique({ where: { slug: "help" } })

  if (!page || !page.isPublished) notFound()

  if (page.allowedRoles && page.allowedRoles.length > 0) {
    const userRole = session?.user?.role
    if (!userRole || !page.allowedRoles.includes(userRole)) notFound()
  }

  let helpData: HelpData = { groups: [] }
  try {
    const parsed = JSON.parse(page.content || "{}")
    if (parsed.groups) helpData = parsed as HelpData
  } catch {}

  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-center text-3xl font-bold tracking-tight">Помощь по ZenithDLC</h1>
      <HelpContent data={helpData} />
    </div>
  )
}
