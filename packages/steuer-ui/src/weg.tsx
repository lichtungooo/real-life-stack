/**
 * TaxForge, der Weg (DEFINITION 16.3 und 16.6): fragen statt Formular. Oben die fünf Schritte als Pfad,
 * darunter groß das, was jetzt dran ist: Sammeln, die Brüche im Konto, eine Frage nach der anderen,
 * die Rechnung, der Ausfüllzettel. Der Mensch sieht nie ein ELSTER-Formular.
 */
import { useEffect, useState } from "react"
import { AlertTriangle, ArrowLeft, ArrowRight, Check, FileText, Inbox, Sparkles } from "lucide-react"
import { euro, regelAus, type Frage, type Kategorie } from "@steuer/core"
import { bereichName, Hauptknopf, Knopf, Zahl } from "./teile.js"
import type { TaxForgeSteuerung } from "./use-taxforge.js"

export function Weg({ t }: { t: TaxForgeSteuerung }) {
  const { s, stand } = t
  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 p-4 sm:p-6">
      <ol className="flex flex-wrap items-center gap-2" aria-label="Schritte">
        {stand.schritte.map((x, i) => (
          <li key={x.id} className="flex items-center gap-2">
            <span aria-current={x.zustand === "jetzt" ? "step" : undefined}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] ${
                x.zustand === "jetzt" ? "border-primary bg-primary/10 font-semibold text-foreground"
                  : x.zustand === "erledigt" ? "border-border bg-muted text-foreground" : "border-dashed text-muted-foreground"}`}>
              {x.zustand === "erledigt" && <Check className="size-3.5 text-emerald-600" aria-hidden />}
              {x.titel}
              {x.zahl ? <span className="rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">{x.zahl}</span> : null}
            </span>
            {i < stand.schritte.length - 1 && <span className="h-px w-3 bg-border" aria-hidden />}
          </li>
        ))}
      </ol>

      {s.rechnung?.gerechnet && <Summen t={t} />}

      {stand.jetzt === "sammeln" && <Sammeln t={t} />}
      {stand.jetzt === "sichten" && <Sichten t={t} />}
      {stand.jetzt === "fragen" && s.fragen && <Fragen t={t} fragen={s.fragen} />}
      {stand.jetzt === "rechnen" && <Rechnen t={t} />}
      {stand.jetzt === "erklaeren" && <Erklaeren t={t} />}

      {s.bestand && (s.bestand.fremde_auszuege.length > 0 || s.bestand.monate_ohne_auszug.length > 0) && (
        <div className="space-y-1.5 rounded-xl border bg-muted/40 p-4 text-sm">
          {s.bestand.monate_ohne_auszug.length > 0 && (
            <p>Ohne Kontoauszug: Monat {s.bestand.monate_ohne_auszug.join(", ")}. Leg die Auszüge in den Ordner des Mandanten.</p>
          )}
          {s.bestand.fremde_auszuege.length > 0 && (
            <p>Im Ordner liegen Auszüge eines anderen Kontos. Sie zählen nicht mit: {s.bestand.fremde_auszuege.join(", ")}</p>
          )}
        </div>
      )}
    </div>
  )
}

function Karte({ titel, satz, children, icon }: { titel: string; satz: string; children?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 text-lg font-semibold">{icon}{titel}</h2>
        <p className="text-sm text-muted-foreground">{satz}</p>
      </div>
      {children}
    </section>
  )
}

function Summen({ t }: { t: TaxForgeSteuerung }) {
  const r = t.s.rechnung!
  const ergebnis = Number(r.ergebnis)
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Zahl titel="Einnahmen" wert={euro(r.einnahmen)} />
      <Zahl titel="Ausgaben" wert={euro(r.ausgaben)} />
      <Zahl titel="Ergebnis" wert={euro(r.ergebnis)} ton={ergebnis >= 0 ? "plus" : "minus"} />
      <Zahl titel={r.bestand_ende ? "Bestand am Ende" : "Neutral"} wert={euro(r.bestand_ende ?? r.neutral)} ton="ruhig" />
    </div>
  )
}

function Sammeln({ t }: { t: TaxForgeSteuerung }) {
  const [laedt, setLaedt] = useState(false)
  const [bericht, setBericht] = useState("")
  return (
    <Karte icon={<Inbox className="size-5 text-primary" aria-hidden />} titel="Unterlagen sammeln" satz={t.stand.satz}>
      <p className="text-sm">TaxForge holt Rechnungen aus deinen Postfächern und Buchungen aus offenen Quellen in deine Ablage. Kontoauszüge lädst du im Online-Banking und legst sie in den Ordner des Mandanten.</p>
      <Hauptknopf laedt={laedt} onClick={async () => {
        setLaedt(true)
        try {
          const b = await t.sammeln()
          setBericht(`${b.bericht.length} Quellen durchgesehen.`)
        } catch (e) {
          setBericht(e instanceof Error ? e.message : String(e))
        } finally { setLaedt(false) }
      }}>{t.stand.knopf}</Hauptknopf>
      {bericht && <p className="text-sm text-muted-foreground" role="status">{bericht}</p>}
    </Karte>
  )
}

function Sichten({ t }: { t: TaxForgeSteuerung }) {
  const brueche = Array.isArray(t.s.bestand?.kette) ? t.s.bestand!.kette as string[] : []
  return (
    <Karte icon={<AlertTriangle className="size-5 text-amber-600" aria-hidden />} titel="Die Kontostände prüfen" satz={t.stand.satz}>
      <ul className="space-y-1.5 text-sm">{brueche.map((b) => <li key={b} className="rounded-lg bg-muted px-3 py-2">{b}</li>)}</ul>
      <p className="text-sm text-muted-foreground">Meist fehlt ein Auszug dazwischen, oder ein Auszug gehört zu einem anderen Konto. Leg den fehlenden Auszug in den Ordner und lade neu.</p>
      <Knopf onClick={() => void t.neuLaden()}>Neu prüfen</Knopf>
    </Karte>
  )
}

function Fragen({ t, fragen }: { t: TaxForgeSteuerung; fragen: Frage[] }) {
  const [i, setI] = useState(0)
  useEffect(() => { if (i >= fragen.length) setI(0) }, [fragen.length, i])
  const f = fragen[Math.min(i, fragen.length - 1)]
  if (!f) return null
  return (
    <Karte icon={<Sparkles className="size-5 text-primary" aria-hidden />} titel={`Frage ${Math.min(i, fragen.length - 1) + 1} von ${fragen.length}`} satz={t.stand.satz}>
      <FrageKarte key={f.id} t={t} frage={f}
        onZurueck={i > 0 ? () => setI(i - 1) : undefined}
        onWeiter={fragen.length > 1 ? () => setI((i + 1) % fragen.length) : undefined} />
    </Karte>
  )
}

export function FrageKarte({ t, frage, onZurueck, onWeiter }: {
  t: TaxForgeSteuerung; frage: Frage; onZurueck?: () => void; onWeiter?: () => void
}) {
  const zeile = t.s.zeilen?.find((z) => z.id === frage.id)
  const vorschlag = regelAus(zeile?.text ?? "")
  const [merken, setMerken] = useState(false)
  const [text, setText] = useState("")
  const [laedt, setLaedt] = useState("")
  const [fehler, setFehler] = useState("")
  const wahl: Kategorie[] = frage.vorschlaege.map((id) => t.s.kategorien.find((k) => k.id === id) ?? { id, name: id, art: "", bereich: "", erklaerung: "" })
  const ein = wahl.filter((k) => k.art !== "neutral")
  const neutral = wahl.filter((k) => k.art === "neutral")
  const antworten = async (k: string) => {
    setLaedt(k); setFehler("")
    try {
      await t.antworten(frage.id, k, { text: text || undefined, als_regel: merken && vorschlag ? vorschlag : undefined })
    } catch (e) {
      setFehler(e instanceof Error ? e.message : String(e))
    } finally { setLaedt("") }
  }
  return (
    <div className="space-y-4">
      <p className="text-[17px] leading-snug">{frage.frage}</p>
      <p className="text-xs text-muted-foreground">Warum wir fragen: {frage.grund}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Wozu gehört das?">
        {ein.map((k) => (
          <Knopf key={k.id} laedt={laedt === k.id} disabled={!!laedt} title={k.erklaerung || undefined} onClick={() => void antworten(k.id)}>{k.name}</Knopf>
        ))}
      </div>
      {neutral.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">Weder Einnahme noch Ausgabe:</p>
          <div className="flex flex-wrap gap-2">
            {neutral.map((k) => (
              <Knopf key={k.id} laedt={laedt === k.id} disabled={!!laedt} title={k.erklaerung || undefined} onClick={() => void antworten(k.id)}>{k.name}</Knopf>
            ))}
          </div>
        </div>
      )}
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">Beschreibung für die Rechnung (frei)</span>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="etwa „Fahrt zum Grundstück“"
          className="h-9 w-full rounded-lg border bg-background px-3 text-sm" />
      </label>
      {vorschlag && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={merken} onChange={(e) => setMerken(e.target.checked)} className="size-4" />
          Bei allen Buchungen mit „{vorschlag}“ genauso
        </label>
      )}
      {fehler && <p className="text-sm text-red-600" role="alert">{fehler}</p>}
      {(onZurueck || onWeiter) && (
        <div className="flex justify-between">
          {onZurueck ? <Knopf onClick={onZurueck}><ArrowLeft className="size-4" aria-hidden />Zurück</Knopf> : <span />}
          {onWeiter && <Knopf onClick={onWeiter}>Später<ArrowRight className="size-4" aria-hidden /></Knopf>}
        </div>
      )}
    </div>
  )
}

/**
 * Rechnen und als Datei ablegen, an einer Stelle für „Rechnen“ und „Erklären“ (Kimi Runde 1, Befund 3):
 * Erfolg nennt die Datei, jeder Fehlschlag steht sichtbar da, nie lautlos.
 */
function Ablegen({ t, haupt, children }: { t: TaxForgeSteuerung; haupt?: boolean; children: React.ReactNode }) {
  const [laedt, setLaedt] = useState(false)
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null)
  const los = async () => {
    setLaedt(true); setMeldung(null)
    try {
      const r = await t.rechnenUndAblegen()
      if (!r.gerechnet) setMeldung({ ok: false, text: `Nicht gerechnet: ${(r.grund ?? []).join(" · ") || "Grund unbekannt"}` })
      else if (!r.datei) setMeldung({ ok: false, text: "Gerechnet, aber nicht abgelegt: Für diesen Mandanten ist kein Ablageordner eingestellt." })
      else setMeldung({ ok: true, text: `Abgelegt: ${r.datei}` })
    } catch (e) {
      setMeldung({ ok: false, text: `Nicht abgelegt: ${e instanceof Error ? e.message : String(e)}` })
    } finally { setLaedt(false) }
  }
  return (
    <>
      {haupt ? <Hauptknopf laedt={laedt} onClick={los}>{children}</Hauptknopf> : <Knopf laedt={laedt} onClick={los}>{children}</Knopf>}
      {meldung && <p role={meldung.ok ? "status" : "alert"} className={`text-sm ${meldung.ok ? "text-muted-foreground" : "text-red-600"}`}>{meldung.text}</p>}
    </>
  )
}

function Rechnen({ t }: { t: TaxForgeSteuerung }) {
  return (
    <Karte icon={<FileText className="size-5 text-primary" aria-hidden />} titel={`Rechnung ${t.s.jahr}`} satz={t.stand.satz}>
      <Ablegen t={t} haupt>{t.stand.knopf}</Ablegen>
    </Karte>
  )
}

function Erklaeren({ t }: { t: TaxForgeSteuerung }) {
  const z = t.s.zettel
  return (
    <Karte icon={<FileText className="size-5 text-primary" aria-hidden />} titel="Ausfüllzettel" satz={t.stand.satz}>
      {z?.bereiche && (
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-normal">Bereich</th><th className="py-1 text-right font-normal">Einnahmen</th><th className="py-1 text-right font-normal">Ausgaben</th></tr></thead>
          <tbody>
            {Object.entries(z.bereiche).map(([b, w]) => (
              <tr key={b} className="border-t"><td className="py-1.5">{bereichName(b)}</td><td className="py-1.5 text-right tabular-nums">{euro(w.einnahmen)}</td><td className="py-1.5 text-right tabular-nums">{euro(w.ausgaben)}</td></tr>
            ))}
          </tbody>
        </table>
      )}
      {z?.je_kategorie && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">Je Kategorie</summary>
          <ul className="mt-2 space-y-1">
            {Object.entries(z.je_kategorie).map(([k, w]) => (
              <li key={k} className="flex justify-between gap-3"><span>{t.kategorieName(k)}</span><span className="tabular-nums">{euro(w)}</span></li>
            ))}
          </ul>
        </details>
      )}
      {z?.hinweis && <p className="text-xs text-muted-foreground">{z.hinweis}</p>}
      <Ablegen t={t}>Rechnung als Datei ablegen</Ablegen>
    </Karte>
  )
}
