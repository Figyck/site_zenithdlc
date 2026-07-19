import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { notFound } from "next/navigation"
import { StaffMemberCard } from "./staff-member-card"

interface StaffGroup {
  name: string
  color: string
  members: { name: string; discord: string; telegram: string }[]
}

interface StaffData {
  groups: StaffGroup[]
}

export default async function StaffPage() {
  const session = await auth()
  const page = await prisma.page.findUnique({ where: { slug: "staff" } })

  if (!page || !page.isPublished) notFound()

  if (page.allowedRoles && page.allowedRoles.length > 0) {
    const userRole = session?.user?.role
    if (!userRole || !page.allowedRoles.includes(userRole)) notFound()
  }

  let staffData: StaffData = { groups: [] }
  try {
    const parsed = JSON.parse(page.content || "{}")
    if (parsed.groups) staffData = parsed as StaffData
  } catch {}

  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-center text-3xl font-bold tracking-tight">Персонал ZenithDLC</h1>

      <div className="mt-12 space-y-12">
        {staffData.groups.map((group, i) => (
          <div key={i}>
            <div className="flex items-center gap-3">
              <span
                className="pl-6 text-xl font-semibold tracking-wide uppercase"
                style={{
                  color: "transparent",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  backgroundImage: `linear-gradient(135deg, ${group.color} 40%, color-mix(in srgb, ${group.color} 60%, white 40%) 100%)`,
                }}
              >
                {group.name}
              </span>
              <hr className="flex-1 border-border" />
            </div>
            <div className="mt-6 space-y-2">
              {group.members.map((member, j) => (
                <StaffMemberCard key={j} member={member} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {staffData.groups.length === 0 && (
        <p className="mt-12 text-center text-muted-foreground">No staff data yet.</p>
      )}


    </div>
  )
}
