/**
 * TrackForge, kleine Bausteine für alle Flächen (DEFINITION 15.2, dritte Fassung): Laden, Mitte,
 * Schalter-Chip, Knopf, Punkt. Ein Ort, damit Leisten, Tabelle und Schublade gleich aussehen.
 */
import type { ButtonHTMLAttributes, ReactNode } from "react"
import { Check, Loader2 } from "lucide-react"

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

/** Ein Schalter des Rezepts: ein Wort, die Erklärung im Tooltip (Regel 3 der Recherche vom 06.10.2026). */
export function Chip({ an, fest, titel, satz, onClick, disabled }: {
  an: boolean; fest?: boolean; titel: string; satz: string; onClick?: () => void; disabled?: boolean
}) {
  return (
    <button type="button" title={satz} aria-pressed={fest ? undefined : an} disabled={disabled || fest} onClick={onClick}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors disabled:cursor-default ${
        fest ? "border-border bg-muted text-muted-foreground"
          : an ? "border-primary bg-primary/10 font-medium text-foreground"
            : "border-border bg-background text-muted-foreground hover:bg-muted"}`}>
      {an && !fest && <Check className="size-3.5 text-primary" aria-hidden />}
      {titel}
    </button>
  )
}

/** Ein ruhiger Knopf mit Rahmen; `laedt` zeigt den Kreisel. */
export function Knopf({ laedt, children, className = "", ...p }: { laedt?: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...p} disabled={laedt || p.disabled}
      className={`inline-flex h-9 items-center gap-2 rounded-lg border bg-background px-3 text-sm hover:bg-muted disabled:opacity-50 ${className}`}>
      {laedt && <Loader2 className="size-4 animate-spin" aria-hidden />}{children}
    </button>
  )
}

/** Der eine Hauptknopf unten. */
export function Hauptknopf({ children, className = "", ...p }: { children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...p}
      className={`inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-[15px] font-semibold text-primary-foreground shadow-sm disabled:opacity-50 ${className}`}>
      {children}
    </button>
  )
}

export function Punkt({ an, children }: { an: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${an ? "bg-emerald-500" : "bg-red-500"}`} aria-hidden />
      <span className="min-w-0 flex-1">{children}</span>
    </li>
  )
}
