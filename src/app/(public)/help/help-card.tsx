"use client"

import { useState } from "react"
import { ChevronDown, ChevronRight } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"

interface HelpCardData {
  title: string
  description: string
}

export function HelpCard({ card }: { card: HelpCardData }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="rounded-xl border bg-card shadow-sm">
      <button
        className="flex w-full items-center gap-3 px-6 py-4 text-left cursor-pointer select-none"
        onClick={() => setOpen(!open)}
      >
        {open ? (
          <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
        )}
        <span className="text-lg font-semibold">{card.title}</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-5 pt-1 text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap border-t">
              {card.description || "No description yet."}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
