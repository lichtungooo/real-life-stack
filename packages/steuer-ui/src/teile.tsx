/**
 * TaxForge, kleine Bausteine (DEFINITION 16.6): Mitte, Laden, Knopf, Hauptknopf, Zahl.
 * Ein Ort, damit Weg, Buchungen und Inspektor gleich aussehen.
 */
import type { ButtonHTMLAttributes, ReactNode } from "react"
import { Loader2 } from "lucide-react"

export function Mitte({ children }: { children: ReactNode }) {
  return <div className="flex h-full min-h-[16rem] items-center justify-center p-6">{children}</div>
}

export function Laedt({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground" role="status">
      <Loader2 className="size-4 animate-spin" aria-hidden /> {text}
    </span>
  )
}

export function Knopf({ laedt, children, className = "", ...p }: { laedt?: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...p} disabled={laedt || p.disabled}
      className={`inline-flex h-9 items-center gap-2 rounded-lg border bg-background px-3 text-sm hover:bg-muted disabled:opacity-50 ${className}`}>
      {laedt && <Loader2 className="size-4 animate-spin" aria-hidden />}{children}
    </button>
  )
}

export function Hauptknopf({ laedt, children, className = "", ...p }: { laedt?: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...p} disabled={laedt || p.disabled}
      className={`inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-[15px] font-semibold text-primary-foreground shadow-sm disabled:opacity-50 ${className}`}>
      {laedt && <Loader2 className="size-4 animate-spin" aria-hidden />}{children}
    </button>
  )
}

/** Eine große Zahl mit Beschriftung, für die Summen des Jahres. */
export function Zahl({ titel, wert, ton }: { titel: string; wert: string; ton?: "plus" | "minus" | "ruhig" }) {
  const farbe = ton === "plus" ? "text-emerald-600 dark:text-emerald-400" : ton === "minus" ? "text-red-600 dark:text-red-400" : "text-foreground"
  return (
    <div className="min-w-0 rounded-xl border bg-card px-4 py-3">
      <div className="text-xs text-muted-foreground">{titel}</div>
      <div className={`mt-0.5 truncate text-lg font-semibold tabular-nums ${farbe}`}>{wert}</div>
    </div>
  )
}

/** Namen der Bereiche eines gemeinnützigen Vereins; Unbekanntes zeigt seine Id (16.9.6). */
const BEREICHE: Record<string, string> = {
  ideell: "Ideeller Bereich",
  vermoegen: "Vermögensverwaltung",
  zweckbetrieb: "Zweckbetrieb",
  wirtschaftlich: "Wirtschaftlicher Geschäftsbetrieb",
}
export const bereichName = (id: string) => BEREICHE[id] ?? id
