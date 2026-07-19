"use client"

import { useState, useEffect, useCallback } from "react"
import { toast } from "sonner"
import { Pencil, Plus, X, GripVertical } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { Portal } from "@/components/portal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

const roleOptions = ["USER", "MODERATOR", "MANAGER", "SUPPORT", "ADMIN"]

interface DashboardItem {
  id: string
  title: string
  href: string
  icon: string
  order: number
  section: string
  hasSeparator: boolean
  allowedRoles: string[]
}

const iconOptions = ["Circle", "User", "Shield", "Users", "FileText", "LayoutDashboard", "Activity", "Settings", "Lock", "Bell", "BookOpen", "HelpCircle"]

function SortableItem({ item, onEdit }: { item: DashboardItem; onEdit: (item: DashboardItem) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div ref={setNodeRef} style={style} className="flex items-center justify-between rounded-xl border px-4 py-3">
      <div className="flex items-center gap-3">
        <button {...attributes} {...listeners} className="cursor-grab touch-none text-muted-foreground hover:text-foreground">
          <GripVertical className="h-4 w-4" />
        </button>
        <div>
          <p className="font-medium">{item.title}</p>
          <p className="text-xs text-muted-foreground">{item.href}{item.hasSeparator ? " · Separator" : ""}</p>
          {item.allowedRoles && item.allowedRoles.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {item.allowedRoles.map((role) => (
                <Badge key={role} variant="secondary" className="text-[10px] px-1.5 py-0">{role}</Badge>
              ))}
            </div>
          )}
        </div>
      </div>
      <Button variant="ghost" size="icon" onClick={() => onEdit(item)}>
        <Pencil className="h-4 w-4" />
      </Button>
    </div>
  )
}

export default function OrchestraPage() {
  const [items, setItems] = useState<DashboardItem[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<DashboardItem | null>(null)
  const [creating, setCreating] = useState(false)
  const [title, setTitle] = useState("")
  const [href, setHref] = useState("")
  const [icon, setIcon] = useState("Circle")
  const [hasSeparator, setHasSeparator] = useState(false)
  const [selectedRoles, setSelectedRoles] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  async function persistOrder(ids: string[]) {
    await fetch("/api/admin/orchestra/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    })
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = items.findIndex((p) => p.id === active.id)
    const newIndex = items.findIndex((p) => p.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const newItems = items.slice()
    const moved = newItems.splice(oldIndex, 1)[0]
    if (!moved) return
    newItems.splice(newIndex, 0, moved)
    setItems(newItems)
    persistOrder(newItems.map((p) => p.id))
  }

  async function loadItems() {
    const res = await fetch("/api/admin/orchestra")
    const json = await res.json()
    if (json.success) setItems(json.data)
    setLoading(false)
  }

  useEffect(() => { loadItems() }, [])

  function resetForm() {
    setEditing(null)
    setCreating(false)
  }

  function openCreate() {
    setCreating(true)
    setEditing(null)
    setTitle("")
    setHref("")
    setIcon("Circle")
    setHasSeparator(false)
    setSelectedRoles([])
  }

  async function handleSave() {
    if (!editing && !creating) return
    setSaving(true)
    try {
      const body = { title, href, icon, hasSeparator, allowedRoles: selectedRoles }
      if (editing) {
        const res = await fetch("/api/admin/orchestra", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editing.id, ...body }),
        })
        const json = await res.json()
        if (!json.success) { toast.error(json.error?.message); return }
        toast.success("Item updated")
      } else {
        const res = await fetch("/api/admin/orchestra", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        })
        const json = await res.json()
        if (!json.success) { toast.error(json.error?.message); return }
        toast.success("Item created")
      }
      resetForm()
      loadItems()
    } finally {
      setSaving(false)
    }
  }

  function editItem(item: DashboardItem) {
    setEditing(item)
    setCreating(false)
    setTitle(item.title)
    setHref(item.href)
    setIcon(item.icon)
    setHasSeparator(item.hasSeparator)
    setSelectedRoles(item.allowedRoles || [])
  }

  function toggleRole(role: string) {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    )
  }

  if (loading) return <p className="text-muted-foreground">Loading...</p>

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Orchestra</h1>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" /> Add Item
        </Button>
      </div>

      <Portal>
        <AnimatePresence>
          {(editing || creating) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-50 flex items-center justify-center"
            >
              <div className="absolute inset-0 bg-background/80 backdrop-blur-xl" onClick={resetForm} />
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="relative w-full max-w-lg mx-4 rounded-2xl border bg-card p-8 shadow-2xl"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold">{creating ? "New Item" : "Edit: " + editing!.title}</h2>
                  <Button variant="ghost" size="icon" onClick={resetForm}>
                    <X className="h-5 w-5" />
                  </Button>
                </div>
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Title</Label>
                      <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Profile" />
                    </div>
                    <div className="space-y-2">
                      <Label>Href</Label>
                      <Input value={href} onChange={(e) => setHref(e.target.value)} placeholder="/profile" />
                    </div>
                    <div className="space-y-2">
                      <Label>Icon</Label>
                      <Select value={icon} onValueChange={setIcon}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {iconOptions.map((opt) => (
                            <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center gap-3 pt-2">
                      <input
                        type="checkbox"
                        id="hasSeparator"
                        checked={hasSeparator}
                        onChange={(e) => setHasSeparator(e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300"
                      />
                      <Label htmlFor="hasSeparator" className="text-sm font-normal cursor-pointer">Separator before this item</Label>
                    </div>
                  </div>
                <div className="space-y-2">
                  <Label>Visible for roles</Label>
                    <div className="flex flex-wrap gap-2">
                      {roleOptions.map((role) => (
                        <Badge
                          key={role}
                          variant={selectedRoles.includes(role) ? "default" : "outline"}
                          className="cursor-pointer select-none"
                          onClick={() => toggleRole(role)}
                        >
                          {role}
                        </Badge>
                      ))}
                      {selectedRoles.length === 0 && (
                        <span className="text-xs text-muted-foreground self-center">All roles (no restrictions)</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <Button onClick={handleSave} loading={saving} disabled={saving || !title || !href}>
                      {creating ? "Create" : "Save"}
                    </Button>
                    <Button variant="outline" onClick={resetForm}>Cancel</Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>

      <Card>
        <CardHeader>
          <CardTitle>Dashboard Items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={items.map((p) => p.id)} strategy={verticalListSortingStrategy}>
              {items.map((item) => (
                <SortableItem key={item.id} item={item} onEdit={editItem} />
              ))}
            </SortableContext>
          </DndContext>
          {items.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">No items yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}


