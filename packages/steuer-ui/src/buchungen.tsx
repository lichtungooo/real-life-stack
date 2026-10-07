/**
 * TaxForge, die Buchungen (DEFINITION 16.6): die Tabelle des Jahres als einzige Scrollfläche, darüber
 * die Filter mit Zahlen, rechts der Inspektor als Side Peek. Jede Zeile trägt ihren Grund.
 */
import { useMemo, useState } from "react"
import { X } from "lucide-react"
import { euro, FILTER, filterZahlen, passt, type FilterId, type Zeile } from "@steuer/core"
import { Knopf } from "./teile.js"
import type { TaxForgeSteuerung } from "./use-taxforge.js"

const datum = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`

export function Buchungen({ t }: { t: TaxForgeSteuerung }) {
  const [filter, setFilter] = useState<FilterId>("alle")
  const [offen, setOffen] = useState<string>("")
  const zeilen = useMemo(() => t.s.zeilen ?? [], [t.s.zeilen])
  const zahlen = useMemo(() => filterZahlen(zeilen, t.arten), [zeilen, t.arten])
  const sichtbar = zeilen.filter((z) => passt(z, filter, t.arten))
  const gewaehlt = zeilen.find((z) => z.id === offen)
  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap gap-2 border-b px-4 py-2" role="tablist" aria-label="Filter">
          {FILTER.map((f) => (
            <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] ${filter === f.id ? "border-primary bg-primary/10 font-medium" : "text-muted-foreground hover:bg-muted"}`}>
              {f.titel}<span className="tabular-nums text-xs">{zahlen[f.id]}</span>
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-background text-left text-xs text-muted-foreground">
              <tr><th className="px-4 py-2 font-normal">Datum</th><th className="px-2 py-2 text-right font-normal">Betrag</th><th className="px-2 py-2 font-normal">Kategorie</th><th className="px-2 py-2 font-normal">Beschreibung</th><th className="hidden px-2 py-2 font-normal md:table-cell">Grund</th></tr>
            </thead>
            <tbody>
              {sichtbar.map((z) => (
                <tr key={z.id} onClick={() => setOffen(z.id)} aria-selected={z.id === offen}
                  className={`h-10 cursor-pointer border-t hover:bg-muted/60 ${z.id === offen ? "bg-primary/5" : ""}`}>
                  <td className="whitespace-nowrap px-4 tabular-nums">{datum(z.datum)}</td>
                  <td className={`whitespace-nowrap px-2 text-right tabular-nums ${Number(z.betrag) < 0 ? "" : "text-emerald-700 dark:text-emerald-400"}`}>{euro(z.betrag)}</td>
                  <td className="px-2">{z.kategorie ? t.kategorieName(z.kategorie) : <span className="text-red-600">offen</span>}</td>
                  <td className="max-w-[18rem] truncate px-2">{z.beschreibung}</td>
                  <td className="hidden max-w-[14rem] truncate px-2 text-muted-foreground md:table-cell">{z.grund}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {sichtbar.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">Keine Buchungen in diesem Filter.</p>}
        </div>
      </div>
      {gewaehlt && <Inspektor key={gewaehlt.id} t={t} zeile={gewaehlt} onZu={() => setOffen("")} />}
    </div>
  )
}

function Inspektor({ t, zeile, onZu }: { t: TaxForgeSteuerung; zeile: Zeile; onZu: () => void }) {
  const [kategorie, setKategorie] = useState(zeile.kategorie)
  const [text, setText] = useState(zeile.beschreibung)
  const [laedt, setLaedt] = useState(false)
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null)
  return (
    <aside aria-label="Buchung" className="fixed inset-0 z-20 flex flex-col overflow-auto bg-background p-4 md:static md:inset-auto md:w-[420px] md:shrink-0 md:border-l">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">{euro(zeile.betrag)} · {datum(zeile.datum)}</h2>
        <button type="button" aria-label="Schliessen" onClick={onZu} className="rounded-md p-1.5 hover:bg-muted"><X className="size-4" /></button>
      </div>
      <dl className="mt-3 space-y-2 text-sm">
        <div><dt className="text-xs text-muted-foreground">Buchung</dt><dd>{zeile.art}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Verwendungszweck</dt><dd className="break-words">{zeile.text}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Auszug</dt><dd>{zeile.auszug}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Grund der Zuordnung</dt><dd>{zeile.grund}</dd></div>
      </dl>
      <div className="mt-4 space-y-3 border-t pt-4">
        <label className="block space-y-1 text-sm">
          <span className="text-muted-foreground">Kategorie</span>
          <select value={kategorie} onChange={(e) => setKategorie(e.target.value)} className="h-9 w-full rounded-lg border bg-background px-2">
            <option value="">offen</option>
            {t.s.kategorien.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
            {kategorie && !t.s.kategorien.some((k) => k.id === kategorie) && <option value={kategorie}>{kategorie}</option>}
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span className="text-muted-foreground">Beschreibung</span>
          <input value={text} onChange={(e) => setText(e.target.value)} className="h-9 w-full rounded-lg border bg-background px-3" />
        </label>
        <Knopf laedt={laedt} disabled={!kategorie} onClick={async () => {
          setLaedt(true); setMeldung(null)
          try {
            await t.antworten(zeile.id, kategorie, { text, notiz: "im Inspektor geändert" })
            setMeldung({ ok: true, text: "Gespeichert." })
          } catch (e) {
            // Ein Fehlschlag bleibt sichtbar; die Zuordnung sieht nie gespeichert aus, wenn sie es nicht ist.
            setMeldung({ ok: false, text: `Nicht gespeichert: ${e instanceof Error ? e.message : String(e)}` })
          } finally { setLaedt(false) }
        }}>Zuordnung speichern</Knopf>
        {meldung && (
          <p role={meldung.ok ? "status" : "alert"} className={`text-sm ${meldung.ok ? "text-muted-foreground" : "text-red-600"}`}>{meldung.text}</p>
        )}
      </div>
    </aside>
  )
}
