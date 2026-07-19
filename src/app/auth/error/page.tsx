import Link from "next/link"
import { AlertTriangle } from "lucide-react"

export default function AuthErrorPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm mx-auto text-center">
        <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10">
          <AlertTriangle className="h-6 w-6 text-destructive" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Authentication Error</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong during authentication.
        </p>
        <div className="mt-8 space-y-3">
          <Link
            href="/auth/login"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-foreground px-8 text-sm font-medium text-background shadow-sm transition-all hover:opacity-90"
          >
            Try again
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-input px-8 text-sm font-medium shadow-sm transition-all hover:bg-accent"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  )
}
