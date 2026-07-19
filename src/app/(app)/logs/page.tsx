"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { formatDate } from "@/lib/utils"
import type { AuditLogEntry } from "@/types"

const actionOptions = [
  { value: "", label: "All actions" },
  { value: "USER_REGISTERED", label: "Registration" },
  { value: "USER_ROLE_CHANGED", label: "Role Change" },
  { value: "USER_BANNED", label: "Banned" },
  { value: "USER_UNBANNED", label: "Unbanned" },
  { value: "USER_DELETED", label: "Deleted" },
  { value: "PASSWORD_CHANGED", label: "Password Change" },
  { value: "PASSWORD_RESET_REQUESTED", label: "Password Reset" },
  { value: "PROFILE_UPDATED", label: "Profile Update" },
  { value: "EMAIL_VERIFIED", label: "Email Verified" },
]

export default function AdminLogsPage() {
  const [page, setPage] = useState(1)
  const [action, setAction] = useState("")

  const { data, isLoading } = useQuery({
    queryKey: ["admin-logs", page, action],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        ...(action && { action }),
      })
      const res = await fetch(`/api/admin/logs?${params}`)
      const json = await res.json()
      if (!json.success) throw new Error(json.error?.message)
      return json
    },
  })

  const totalPages = data?.pagination?.totalPages || 1

  return (
    <div className="mx-auto max-w-5xl space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Audit Logs</h1>
        <p className="mt-1 text-sm text-muted-foreground">Track all platform activity</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Activity Log</CardTitle>
            <Select value={action} onValueChange={(v) => { setAction(v); setPage(1) }}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="All actions" />
              </SelectTrigger>
              <SelectContent>
                {actionOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl border p-4">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-lg" />
                </div>
              ))}
            </div>
          ) : data?.data?.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <p className="text-sm font-medium">No logs found</p>
              <p className="text-xs text-muted-foreground">Try adjusting your filters.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {data?.data?.map((log: AuditLogEntry, i: number) => (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-start justify-between rounded-xl border p-4 transition-colors hover:bg-muted/30"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="shrink-0">{log.action.replace(/_/g, " ")}</Badge>
                      {log.user && (
                        <span className="text-sm text-muted-foreground">
                          by {log.user.name || log.user.email || "Unknown"}
                        </span>
                      )}
                    </div>
                    {!!log.metadata && (
                      <pre className="mt-1.5 text-xs text-muted-foreground overflow-hidden">
                        {JSON.stringify(log.metadata, null, 2)}
                      </pre>
                    )}
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {formatDate(log.createdAt)}
                      {log.ipAddress && ` · ${log.ipAddress}`}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between border-t pt-4">
              <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
