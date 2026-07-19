import Link from "next/link"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { UserHeaderActions } from "@/components/user-header-actions"

export const dynamic = "force-dynamic"

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  const userRole = session?.user?.role

  const allPages = await prisma.page.findMany({
    where: { isPublished: true },
    orderBy: { order: "asc" },
    select: { title: true, slug: true, allowedRoles: true },
  })

  const pages = allPages.filter((page) => {
    if (!page.allowedRoles || page.allowedRoles.length === 0) return true
    if (!userRole) return false
    return page.allowedRoles.includes(userRole)
  })

  return (
    <div className="relative min-h-screen">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-xl">
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-3 items-center px-6">
          <Link href="/" className="bg-gradient-to-br from-gray-900 via-gray-600 to-gray-400 bg-clip-text text-transparent dark:from-white dark:via-gray-200 dark:to-gray-400 text-lg font-bold tracking-tight justify-self-start">
            ZNTHControl
          </Link>
          <nav className="flex items-center justify-center gap-6">
            {pages.map((page) => (
              <Link key={page.slug} href={`/${page.slug}`} className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                {page.title}
              </Link>
            ))}
          </nav>
          <nav className="flex items-center justify-end gap-3">
            {session ? (
              <UserHeaderActions />
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="inline-flex h-10 items-center justify-center rounded-xl px-5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Sign in
                </Link>
                <Link
                  href="/auth/register"
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-foreground px-5 text-sm font-medium text-background transition-all hover:opacity-90 active:scale-[0.98]"
                >
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main>
        {children}
      </main>
    </div>
  )
}
