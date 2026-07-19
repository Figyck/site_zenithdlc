"use client"

import { useState, useEffect, useCallback } from "react"
import { toast } from "sonner"
import { Plus, Pencil, Trash2, Globe, GlobeOff, GripVertical, ArrowLeft, X, PlusCircle, ChevronDown, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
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
import { motion, AnimatePresence } from "framer-motion"
import { Portal } from "@/components/portal"

const roleOptions = ["USER", "MODERATOR", "MANAGER", "SUPPORT", "ADMIN"]

interface StaffMember { name: string; discord: string; telegram: string }
interface StaffGroup { name: string; color: string; members: StaffMember[] }
interface HelpCard { title: string; description: string }
interface HelpGroup { name: string; color: string; cards: HelpCard[] }

interface Page {
  id: string
  title: string
  slug: string
  content: string
  isPublished: boolean
  order: number
  allowedRoles: string[]
}

function SortablePage({
  page,
  index,
  pages,
  onTogglePublish,
  onEdit,
  onDelete,
}: {
  page: Page
  index: number
  pages: Page[]
  onTogglePublish: (page: Page) => void
  onEdit: (page: Page) => void
  onDelete: (id: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: page.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div ref={setNodeRef} style={style} className="flex items-center justify-between px-6 py-4 bg-background">
      <div className="flex items-center gap-4">
        <button {...attributes} {...listeners} className="cursor-grab touch-none text-muted-foreground hover:text-foreground">
          <GripVertical className="h-4 w-4" />
        </button>
        <div>
          <p className="font-medium">{page.title}</p>
          <p className="text-sm text-muted-foreground">/{page.slug}</p>
          {page.allowedRoles && page.allowedRoles.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {page.allowedRoles.map((role) => (
                <Badge key={role} variant="secondary" className="text-[10px] px-1.5 py-0">{role}</Badge>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => onTogglePublish(page)}>
          {page.isPublished ? <Globe className="h-4 w-4" /> : <GlobeOff className="h-4 w-4" />}
        </Button>
        <Button variant="ghost" size="icon" onClick={() => onEdit(page)}>
          <Pencil className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => onDelete(page.id)}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

function SortableMemberItem({ member, gi, mi, staffGroups, setStaffGroups, expandedMembers, setExpandedMembers }: {
  member: StaffMember
  gi: number
  mi: number
  staffGroups: StaffGroup[]
  setStaffGroups: React.Dispatch<React.SetStateAction<StaffGroup[]>>
  expandedMembers: Set<string>
  setExpandedMembers: React.Dispatch<React.SetStateAction<Set<string>>>
}) {
  const memberKey = `${gi}-${mi}`
  const isExpanded = expandedMembers.has(memberKey)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: memberKey })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  function update(fn: (m: StaffMember) => void) {
    const g = [...staffGroups]
    const grp = g[gi]
    const mbr = grp?.members[mi]
    if (mbr) { fn(mbr); setStaffGroups(g) }
  }

  function remove() {
    const g = [...staffGroups]
    const grp = g[gi]
    if (grp) { grp.members = grp.members.filter((_, j) => j !== mi); setStaffGroups(g) }
  }

  return (
    <div ref={setNodeRef} style={style} className="rounded-md border">
      <div
        className="flex items-center gap-2 px-3 py-2 cursor-pointer select-none"
        onClick={() => {
          const next = new Set(expandedMembers)
          if (isExpanded) next.delete(memberKey)
          else next.add(memberKey)
          setExpandedMembers(next)
        }}
      >
        <button {...attributes} {...listeners} className="cursor-grab touch-none text-muted-foreground hover:text-foreground">
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        {isExpanded ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        )}
        <span className="flex-1 text-sm truncate">
          {member.name || "New member"}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0"
          onClick={(e) => { e.stopPropagation(); remove() }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="space-y-2 px-3 pb-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Name</label>
                <Input
                  value={member.name}
                  onChange={(e) => update((m) => { m.name = e.target.value })}
                  placeholder="Name"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Discord</label>
                <Input
                  value={member.discord}
                  onChange={(e) => update((m) => { m.discord = e.target.value })}
                  placeholder="username"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Telegram</label>
                <Input
                  value={member.telegram}
                  onChange={(e) => update((m) => { m.telegram = e.target.value })}
                  placeholder="@username"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function StaffGroupEditor({ groups, setGroups, expandedGroups, setExpandedGroups, expandedMembers, setExpandedMembers }: {
  groups: StaffGroup[]
  setGroups: React.Dispatch<React.SetStateAction<StaffGroup[]>>
  expandedGroups: Set<string>
  setExpandedGroups: React.Dispatch<React.SetStateAction<Set<string>>>
  expandedMembers: Set<string>
  setExpandedMembers: React.Dispatch<React.SetStateAction<Set<string>>>
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Label>Staff Groups</Label>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setGroups([...groups, { name: "", color: "#3b82f6", members: [] }])}
        >
          <PlusCircle className="mr-1 h-4 w-4" /> Add Group
        </Button>
      </div>
      {groups.map((group, gi) => {
        const groupKey = `g-${gi}`
        const isGroupExpanded = expandedGroups.has(groupKey)
        return (
        <div key={gi} className="rounded-lg border">
          <div
            className="flex items-center gap-2 px-4 py-3 cursor-pointer select-none"
            onClick={() => {
              const next = new Set(expandedGroups)
              if (isGroupExpanded) next.delete(groupKey)
              else next.add(groupKey)
              setExpandedGroups(next)
            }}
          >
            {isGroupExpanded ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
            <span className="flex-1 text-sm truncate font-medium">
              {group.name || "New group"}
            </span>
            <span
              className="h-4 w-4 shrink-0 rounded-full border"
              style={{ backgroundColor: group.color || "#3b82f6" }}
            />
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0"
              onClick={(e) => {
                e.stopPropagation()
                setGroups(groups.filter((_, i) => i !== gi))
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
          <AnimatePresence initial={false}>
            {isGroupExpanded && (
              <motion.div
                key="content"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="space-y-4 px-4 pb-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={group.color || "#3b82f6"}
                      onChange={(e) => {
                        const g = [...groups]
                        const grp = g[gi]
                        if (grp) grp.color = e.target.value
                        setGroups(g)
                      }}
                      className="h-8 w-8 cursor-pointer rounded border shrink-0"
                    />
                    <Input
                      value={group.name}
                      onChange={(e) => {
                        const g = [...groups]
                        const grp = g[gi]
                        if (grp) grp.name = e.target.value
                        setGroups(g)
                      }}
                      placeholder="Group name"
                    />
                  </div>
                  <DndContext onDragEnd={(e) => {
                    const { active, over } = e
                    if (!over || active.id === over.id) return
                    const activeId = String(active.id)
                    const overId = String(over.id)
                    const oldIndex = parseInt(activeId.split("-")[1]!)
                    const newIndex = parseInt(overId.split("-")[1]!)
                    if (isNaN(oldIndex) || isNaN(newIndex)) return
                    const g = [...groups]
                    const grp = g[gi]
                    if (!grp) return
                    const moved = grp.members.splice(oldIndex, 1)[0]
                    if (!moved) return
                    grp.members.splice(newIndex, 0, moved)
                    setGroups(g)
                  }}>
                    <SortableContext items={group.members.map((_, mi) => `${gi}-${mi}`)} strategy={verticalListSortingStrategy}>
                      <div className="space-y-1">
                        {group.members.map((member, mi) => (
                          <SortableMemberItem
                            key={`${gi}-${mi}`}
                            member={member}
                            gi={gi}
                            mi={mi}
                            staffGroups={groups}
                            setStaffGroups={setGroups}
                            expandedMembers={expandedMembers}
                            setExpandedMembers={setExpandedMembers}
                          />
                        ))}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const g = [...groups]
                            const grp = g[gi]
                            if (grp) {
                              grp.members.push({ name: "", discord: "", telegram: "" })
                              setGroups(g)
                            }
                          }}
                        >
                          <PlusCircle className="mr-1 h-3 w-3" /> Add member
                        </Button>
                      </div>
                    </SortableContext>
                  </DndContext>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        )
      })}
    </div>
  )
}

function HelpGroupEditor({ groups, setGroups, expandedGroups, setExpandedGroups, expandedCards, setExpandedCards }: {
  groups: HelpGroup[]
  setGroups: React.Dispatch<React.SetStateAction<HelpGroup[]>>
  expandedGroups: Set<string>
  setExpandedGroups: React.Dispatch<React.SetStateAction<Set<string>>>
  expandedCards: Set<string>
  setExpandedCards: React.Dispatch<React.SetStateAction<Set<string>>>
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Label>Help Groups</Label>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setGroups([...groups, { name: "", color: "#3b82f6", cards: [] }])}
        >
          <PlusCircle className="mr-1 h-4 w-4" /> Add Group
        </Button>
      </div>
      {groups.map((group, gi) => {
        const groupKey = `g-${gi}`
        const isGroupExpanded = expandedGroups.has(groupKey)
        return (
        <div key={gi} className="rounded-lg border">
          <div
            className="flex items-center gap-2 px-4 py-3 cursor-pointer select-none"
            onClick={() => {
              const next = new Set(expandedGroups)
              if (isGroupExpanded) next.delete(groupKey)
              else next.add(groupKey)
              setExpandedGroups(next)
            }}
          >
            {isGroupExpanded ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
            <span className="flex-1 text-sm truncate font-medium">
              {group.name || "New group"}
            </span>
            <span
              className="h-4 w-4 shrink-0 rounded-full border"
              style={{ backgroundColor: group.color || "#3b82f6" }}
            />
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0"
              onClick={(e) => {
                e.stopPropagation()
                setGroups(groups.filter((_, i) => i !== gi))
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
          <AnimatePresence initial={false}>
            {isGroupExpanded && (
              <motion.div
                key="content"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="space-y-4 px-4 pb-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={group.color || "#3b82f6"}
                      onChange={(e) => {
                        const g = [...groups]
                        const grp = g[gi]
                        if (grp) grp.color = e.target.value
                        setGroups(g)
                      }}
                      className="h-8 w-8 cursor-pointer rounded border shrink-0"
                    />
                    <Input
                      value={group.name}
                      onChange={(e) => {
                        const g = [...groups]
                        const grp = g[gi]
                        if (grp) grp.name = e.target.value
                        setGroups(g)
                      }}
                      placeholder="Group name"
                    />
                  </div>
                  <div className="space-y-1">
                    {group.cards.map((card, ci) => {
                      const cardKey = `${gi}-${ci}`
                      const isCardExpanded = expandedCards.has(cardKey)
                      return (
                        <div key={ci} className="rounded-md border">
                          <div
                            className="flex items-center gap-2 px-3 py-2 cursor-pointer select-none"
                            onClick={() => {
                              const next = new Set(expandedCards)
                              if (isCardExpanded) next.delete(cardKey)
                              else next.add(cardKey)
                              setExpandedCards(next)
                            }}
                          >
                            {isCardExpanded ? (
                              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                            )}
                            <span className="flex-1 text-sm truncate">
                              {card.title || "New card"}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 shrink-0"
                              onClick={(e) => {
                                e.stopPropagation()
                                const g = [...groups]
                                const grp = g[gi]
                                if (grp) { grp.cards = grp.cards.filter((_, j) => j !== ci); setGroups(g) }
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                          <AnimatePresence initial={false}>
                            {isCardExpanded && (
                              <motion.div
                                key="content"
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2, ease: "easeInOut" }}
                                className="overflow-hidden"
                              >
                                <div className="space-y-2 px-3 pb-3">
                                  <div>
                                    <label className="text-xs text-muted-foreground mb-1 block">Title</label>
                                    <Input
                                      value={card.title}
                                      onChange={(e) => {
                                        const g = [...groups]
                                        const grp = g[gi]
                                        const c = grp?.cards[ci]
                                        if (c) c.title = e.target.value
                                        setGroups(g)
                                      }}
                                      placeholder="Card title"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-xs text-muted-foreground mb-1 block">Description</label>
                                    <Textarea
                                      value={card.description}
                                      onChange={(e) => {
                                        const g = [...groups]
                                        const grp = g[gi]
                                        const c = grp?.cards[ci]
                                        if (c) c.description = e.target.value
                                        setGroups(g)
                                      }}
                                      placeholder="Explanation..."
                                      rows={4}
                                    />
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )
                    })}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const g = [...groups]
                        const grp = g[gi]
                        if (grp) {
                          grp.cards.push({ title: "", description: "" })
                          setGroups(g)
                        }
                      }}
                    >
                      <PlusCircle className="mr-1 h-3 w-3" /> Add card
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        )
      })}
    </div>
  )
}

export default function AdminPagesPage() {
  const [pages, setPages] = useState<Page[]>([])
  const [loading, setLoading] = useState(true)
  const [editModal, setEditModal] = useState<Page | null>(null)
  const [creating, setCreating] = useState(false)
  const [title, setTitle] = useState("")
  const [slug, setSlug] = useState("")
  const [content, setContent] = useState("")
  const [selectedRoles, setSelectedRoles] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [staffGroups, setStaffGroups] = useState<StaffGroup[]>([])
  const [helpGroups, setHelpGroups] = useState<HelpGroup[]>([])
  const [expandedMembers, setExpandedMembers] = useState<Set<string>>(new Set())
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set())

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  async function loadPages() {
    const res = await fetch("/api/admin/pages")
    const json = await res.json()
    if (json.success) setPages(json.data)
    setLoading(false)
  }

  useEffect(() => { loadPages() }, [])

  function resetForm() {
    setTitle("")
    setSlug("")
    setContent("")
    setSelectedRoles([])
    setEditModal(null)
    setCreating(false)
  }

  async function handleSave() {
    setSaving(true)
    try {
      const isStaff = editModal?.slug === "staff"
      const isHelp = editModal?.slug === "help"
      const finalContent = isStaff ? JSON.stringify({ groups: staffGroups }) : isHelp ? JSON.stringify({ groups: helpGroups }) : content
      const body: Record<string, unknown> = { title, slug, content: finalContent, allowedRoles: selectedRoles }
      if (editModal) {
        const res = await fetch("/api/admin/pages", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editModal.id, ...body }),
        })
        const json = await res.json()
        if (!json.success) { toast.error(json.error?.message); return }
        toast.success("Page updated")
        setEditModal(null)
      } else {
        const res = await fetch("/api/admin/pages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        })
        const json = await res.json()
        if (!json.success) { toast.error(json.error?.message); return }
        toast.success("Page created")
        resetForm()
      }
      loadPages()
    } finally {
      setSaving(false)
    }
  }

  async function handleTogglePublish(page: Page) {
    const res = await fetch("/api/admin/pages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: page.id, isPublished: !page.isPublished }),
    })
    const json = await res.json()
    if (!json.success) { toast.error(json.error?.message); return }
    toast.success(page.isPublished ? "Page hidden" : "Page published")
    loadPages()
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this page?")) return
    const res = await fetch(`/api/admin/pages?id=${id}`, { method: "DELETE" })
    const json = await res.json()
    if (!json.success) { toast.error(json.error?.message); return }
    toast.success("Page deleted")
    loadPages()
  }

  async function persistOrder(ids: string[]) {
    await fetch("/api/admin/pages/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    })
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = pages.findIndex((p) => p.id === active.id)
    const newIndex = pages.findIndex((p) => p.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const newPages = pages.slice()
    const moved = newPages.splice(oldIndex, 1)[0]
    if (!moved) return
    newPages.splice(newIndex, 0, moved)
    setPages(newPages)
    persistOrder(newPages.map((p) => p.id))
  }

  function editPage(page: Page) {
    setEditModal(page)
    setTitle(page.title)
    setSlug(page.slug)
    setContent(page.content)
    setSelectedRoles(page.allowedRoles || [])
    if (page.slug === "staff") {
      try {
        const parsed = JSON.parse(page.content || "{}")
        const groups: StaffGroup[] = (parsed.groups || []).map((g: any) => ({
          name: g.name || "",
          color: g.color || "#3b82f6",
          members: (g.members || []).map((m: any) => ({
            name: m.name || "",
            discord: m.discord || "",
            telegram: m.telegram || m.contact || "",
          })),
        }))
        setStaffGroups(groups)
        setHelpGroups([])
      } catch { setStaffGroups([]); setHelpGroups([]) }
    } else if (page.slug === "help") {
      try {
        const parsed = JSON.parse(page.content || "{}")
        const groups: HelpGroup[] = (parsed.groups || []).map((g: any) => ({
          name: g.name || "",
          color: g.color || "#3b82f6",
          cards: (g.cards || g.members || []).map((c: any) => ({
            title: c.title || c.name || "",
            description: c.description || "",
          })),
        }))
        setHelpGroups(groups)
        setStaffGroups([])
      } catch { setHelpGroups([]); setStaffGroups([]) }
    } else {
      setStaffGroups([])
      setHelpGroups([])
    }
  }

  function toggleRole(role: string) {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    )
  }

  if (loading) return <p className="text-muted-foreground">Loading...</p>

  return (
    <div className="space-y-6">
      {creating ? (
        <>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={resetForm}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold tracking-tight">New Page</h1>
          </div>
          <div className="rounded-xl border p-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Page title" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">Slug</Label>
              <Input id="slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="page-slug" />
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
            <div className="space-y-2">
              <Label htmlFor="content">Content</Label>
              <Textarea id="content" value={content} onChange={(e) => setContent(e.target.value)} rows={10} placeholder="Page content..." />
            </div>
            <div className="flex gap-3">
              <Button onClick={handleSave} loading={saving} disabled={saving || !title || !slug}>
                {editModal ? "Save" : "Create"}
              </Button>
              <Button variant="outline" onClick={resetForm}>Cancel</Button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold tracking-tight">Pages</h1>
            <Button onClick={() => setCreating(true)}>
              <Plus className="mr-2 h-4 w-4" /> New Page
            </Button>
          </div>

          <div className="rounded-xl border">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={pages.map((p) => p.id)} strategy={verticalListSortingStrategy}>
                <div className="divide-y">
                  {pages.map((page, index) => (
                    <SortablePage
                      key={page.id}
                      page={page}
                      index={index}
                      pages={pages}
                      onTogglePublish={handleTogglePublish}
                      onEdit={editPage}
                      onDelete={handleDelete}
                    />
                  ))}
                  {pages.length === 0 && (
                    <p className="px-6 py-8 text-center text-sm text-muted-foreground">No pages yet</p>
                  )}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        </>
      )}
      <Portal>
        <AnimatePresence>
          {editModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-50 flex items-center justify-center"
            >
              <div className="absolute inset-0 bg-background/80 backdrop-blur-xl" onClick={() => setEditModal(null)} />
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="relative w-full max-w-lg mx-4 rounded-2xl border bg-card p-8 shadow-2xl"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold">Edit: {editModal.title}</h2>
                  <Button variant="ghost" size="icon" onClick={() => setEditModal(null)}>
                    <X className="h-5 w-5" />
                  </Button>
                </div>
                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="edit-title">Title</Label>
                    <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Page title" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-slug">Slug</Label>
                    <Input id="edit-slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="page-slug" />
                  </div>
                  {editModal?.slug === "staff" ? (
                    <StaffGroupEditor
                      groups={staffGroups}
                      setGroups={setStaffGroups}
                      expandedGroups={expandedGroups}
                      setExpandedGroups={setExpandedGroups}
                      expandedMembers={expandedMembers}
                      setExpandedMembers={setExpandedMembers}
                    />
                  ) : editModal?.slug === "help" ? (
                    <HelpGroupEditor
                      groups={helpGroups}
                      setGroups={setHelpGroups}
                      expandedGroups={expandedGroups}
                      setExpandedGroups={setExpandedGroups}
                      expandedCards={expandedCards}
                      setExpandedCards={setExpandedCards}
                    />
                  ) : (
                    <div className="space-y-2">
                      <Label htmlFor="edit-content">Content</Label>
                      <Textarea id="edit-content" value={content} onChange={(e) => setContent(e.target.value)} rows={10} placeholder="Page content..." />
                    </div>
                  )}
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
                  <div className="flex justify-end gap-3 pt-2">
                    <Button variant="outline" onClick={() => setEditModal(null)}>Cancel</Button>
                    <Button onClick={handleSave} loading={saving} disabled={saving || !title || !slug}>Save</Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
    </div>
  )
}














