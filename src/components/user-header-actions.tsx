"use client"

import { useSession } from "next-auth/react"
import { signOut } from "next-auth/react"
import { useTheme } from "next-themes"
import { Sun, Moon } from "lucide-react"
import Link from "next/link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export function UserHeaderActions() {
  const { data: session } = useSession()
  const { theme, setTheme } = useTheme()

  if (!session?.user) return null

  const initials = session.user.name
    ? session.user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : session.user.email?.charAt(0).toUpperCase() || "U"

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-input bg-background text-muted-foreground shadow-sm transition-all hover:bg-accent hover:text-foreground active:scale-[0.98]"
      >
        <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
        <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      </button>
      <Link
        href="/profile"
        className="flex items-center gap-2.5 rounded-xl border border-input bg-background px-3 py-1.5 text-sm font-medium shadow-sm transition-all hover:bg-accent hover:shadow-sm active:scale-[0.98]"
      >
        <Avatar className="h-6 w-6">
          <AvatarImage src={session.user.image || ""} />
          <AvatarFallback className="text-[8px]">{initials}</AvatarFallback>
        </Avatar>
        <span>{session.user.name || session.user.email}</span>
      </Link>
      <button
        onClick={() => signOut({ callbackUrl: "/" })}
        className="inline-flex h-10 items-center justify-center rounded-xl border border-input bg-background px-5 text-sm font-medium shadow-sm transition-all hover:bg-accent active:scale-[0.98]"
      >
        Выйти
      </button>
    </div>
  )
}
