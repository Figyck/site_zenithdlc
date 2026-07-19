import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { notFound } from "next/navigation"

export default async function DynamicPage({ params }: { params: Promise<{ slug: string }> }) {
  const session = await auth()
  const { slug } = await params

  const page = await prisma.page.findUnique({ where: { slug } })

  if (!page || !page.isPublished) notFound()

  if (page.allowedRoles && page.allowedRoles.length > 0) {
    const userRole = session?.user?.role
    if (!userRole || !page.allowedRoles.includes(userRole)) notFound()
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight">{page.title}</h1>
      <div className="mt-6 whitespace-pre-wrap text-lg leading-8 text-muted-foreground">
        {page.content || "Coming soon..."}
      </div>
    </div>
  )
}
