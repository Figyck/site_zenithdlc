"use client"

import { SessionProvider } from "@/lib/session-provider"
import { QueryProvider } from "@/lib/query-provider"
import { ThemeProvider } from "@/lib/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "sonner"
import type { ReactNode } from "react"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <QueryProvider>
        <ThemeProvider>
          <TooltipProvider delayDuration={200}>
            {children}
            <Toaster
              richColors
              position="top-right"
              toastOptions={{
                style: {
                  borderRadius: "12px",
                  border: "1px solid var(--border)",
                },
              }}
            />
          </TooltipProvider>
        </ThemeProvider>
      </QueryProvider>
    </SessionProvider>
  )
}
