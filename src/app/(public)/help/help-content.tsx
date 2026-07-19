"use client"

import { useState, useMemo } from "react"
import { Search } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { Input } from "@/components/ui/input"
import { HelpCard } from "./help-card"

interface HelpGroup {
  name: string
  color: string
  cards: { title: string; description: string }[]
}

export function HelpContent({ data }: { data: { groups: HelpGroup[] } }) {
  const [query, setQuery] = useState("")

  const filtered = useMemo(() => {
    if (!query.trim()) return data.groups
    const q = query.toLowerCase()
    return data.groups
      .map((g) => ({
        ...g,
        cards: g.cards.filter((c) => c.title.toLowerCase().includes(q)),
      }))
      .filter((g) => g.cards.length > 0)
  }, [query, data.groups])

  return (
    <>
      <div className="relative mt-8">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Search cards..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <AnimatePresence mode="popLayout">
        <div className="mt-8 space-y-12">
          {filtered.map((group, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
            >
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
              <AnimatePresence mode="popLayout" initial={false}>
                <div className="mt-6 space-y-3">
                  {group.cards.map((card, j) => (
                    <motion.div
                      key={`${group.name}-${j}`}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2, ease: "easeInOut" }}
                      layout
                    >
                      <HelpCard card={card} />
                    </motion.div>
                  ))}
                </div>
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {filtered.length === 0 && (
          <motion.p
            key={query ? "no-match" : "empty"}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="mt-12 text-center text-muted-foreground"
          >
            {query ? "No matching cards found." : "No help data yet."}
          </motion.p>
        )}
      </AnimatePresence>
    </>
  )
}
