import { Sparkles } from "lucide-react"

export default function HomePage() {
  return (
    <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-2xl flex-col items-center justify-center px-6 text-center">
      <h1 className="bg-gradient-to-br from-gray-900 via-gray-600 to-gray-400 bg-clip-text text-transparent dark:from-white dark:via-gray-200 dark:to-gray-400 text-4xl font-bold tracking-tight sm:text-6xl">
        ZENITHCONTROL
      </h1>
      <p className="mt-6 text-lg leading-8 text-muted-foreground">
        Это вспомогательный сайт для стафф зенита, в котором можно посмотреть все действующие мануалы и прочее
      </p>
      <div className="mt-8 inline-flex items-center gap-2 rounded-full border bg-muted px-4 py-1.5 text-sm text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5" />
        <span>amnesia</span>
      </div>
    </section>
  )
}
