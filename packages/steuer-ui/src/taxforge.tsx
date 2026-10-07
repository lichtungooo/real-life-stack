/**
 * TaxForge, die Steuer-Werkstatt im Space (DEFINITION Teil 16, Stufe 1, freigegeben von Timo am 07.10.2026).
 * Oben die Leiste mit Mandant, Jahr und den zwei Ansichten; „Der Weg“ führt mit Fragen statt Formular,
 * „Die Buchungen“ zeigt das Jahr als Tabelle. Die Arbeit macht der Dienst auf dem eigenen Rechner;
 * Belege, Auszüge und Zugänge verlassen ihn nie.
 */
import { useState } from "react"
import { Receipt, RefreshCw } from "lucide-react"
import type { TaxForge as Dienst } from "@steuer/core"
import { Buchungen } from "./buchungen.js"
import { Hauptknopf, Knopf, Laedt, Mitte } from "./teile.js"
import { jahreZurWahl, useTaxForge, type TaxForgeSteuerung } from "./use-taxforge.js"
import { Weg } from "./weg.js"

export type TaxForgeProps = {
  dienst: Dienst
  anfangsMandant?: string
  anfangsJahr?: string
  onMandant?: (m: string) => void
  onJahr?: (j: string) => void
  /** Die Adresse des Dienstes ändern; die App merkt sie sich je Rechner. */
  onAdresse?: (adresse: string) => void
}

export function TaxForge({ dienst, anfangsMandant, anfangsJahr, onMandant, onJahr, onAdresse }: TaxForgeProps) {
  const t = useTaxForge(dienst, { anfangsMandant, anfangsJahr, onMandant, onJahr })
  if (t.s.verbindung === "pruefe") return <Mitte><Laedt text="Verbinde mit TaxForge …" /></Mitte>
  if (t.s.verbindung === "fehlt") return <DienstFehlt adresse={dienst.adresse} onNochmal={t.verbinden} onAdresse={onAdresse} />
  if (t.s.mandanten.length === 0) return <MandantAnlegen t={t} />
  return (
    <div className="flex h-full min-h-[32rem] flex-col overflow-hidden bg-background">
      <Kopf t={t} />
      {t.s.fehler && <p className="border-b bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{t.s.fehler}</p>}
      {t.s.ansicht === "weg"
        ? <div className="min-h-0 flex-1 overflow-auto">{t.s.bestand ? <Weg t={t} /> : <Mitte><Laedt text="Lese die Unterlagen …" /></Mitte>}</div>
        : <Buchungen t={t} />}
    </div>
  )
}

function Kopf({ t }: { t: TaxForgeSteuerung }) {
  const { s } = t
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
      <span className="mr-1 inline-flex items-center gap-2 font-semibold"><Receipt className="size-5 text-primary" aria-hidden />TaxForge</span>
      <label className="sr-only" htmlFor="tf-mandant">Mandant</label>
      <select id="tf-mandant" value={s.mandant} onChange={(e) => t.mandantWaehlen(e.target.value)} className="h-9 max-w-[16rem] rounded-lg border bg-background px-2 text-sm">
        {s.mandanten.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select>
      <label className="sr-only" htmlFor="tf-jahr">Jahr</label>
      <select id="tf-jahr" value={s.jahr} onChange={(e) => t.jahrWaehlen(e.target.value)} className="h-9 rounded-lg border bg-background px-2 text-sm">
        {(jahreZurWahl().includes(s.jahr) ? jahreZurWahl() : [s.jahr, ...jahreZurWahl()]).map((j) => <option key={j} value={j}>{j}</option>)}
      </select>
      <div className="ml-auto flex items-center gap-1 rounded-lg border p-0.5" role="tablist" aria-label="Ansicht">
        {([["weg", "Der Weg"], ["buchungen", "Die Buchungen"]] as const).map(([id, titel]) => (
          <button key={id} type="button" role="tab" aria-selected={s.ansicht === id} onClick={() => t.ansichtWaehlen(id)}
            className={`h-8 rounded-md px-3 text-sm ${s.ansicht === id ? "bg-primary/10 font-medium" : "text-muted-foreground hover:bg-muted"}`}>{titel}</button>
        ))}
      </div>
      <button type="button" aria-label="Neu laden" onClick={() => void t.neuLaden()} className="rounded-md p-2 hover:bg-muted">
        <RefreshCw className={`size-4 ${s.laedt ? "animate-spin" : ""}`} aria-hidden />
      </button>
    </div>
  )
}

function DienstFehlt({ adresse, onNochmal, onAdresse }: { adresse: string; onNochmal: () => void; onAdresse?: (a: string) => void }) {
  const [neu, setNeu] = useState(adresse)
  return (
    <Mitte>
      <div className="w-full max-w-lg space-y-4 rounded-2xl border bg-card p-6 text-sm shadow-sm">
        <div className="flex items-center gap-2 text-lg font-semibold"><Receipt className="size-5 text-primary" aria-hidden /> TaxForge läuft auf deinem Rechner</div>
        <p className="text-muted-foreground">
          Deine Belege und Kontoauszüge bleiben bei dir. Die Arbeit macht die TaxForge Werkstatt auf deinem Rechner; diese Seite
          spricht mit ihr unter <code className="rounded bg-muted px-1">{adresse}</code>.
        </p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Im Real Life Stack in den Ordner <code className="rounded bg-muted px-1">werkstatt/taxforge</code> wechseln und einmal <code className="rounded bg-muted px-1">pip install -e .</code> ausführen.</li>
          <li>Die Werkstatt starten: <code className="rounded bg-muted px-1">python -m taxforge</code></li>
        </ol>
        <div className="flex flex-wrap items-center gap-2">
          <Hauptknopf onClick={onNochmal}>Noch einmal verbinden</Hauptknopf>
          {onAdresse && (
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); onAdresse(neu) }}>
              <label className="sr-only" htmlFor="tf-adresse">Adresse der Werkstatt</label>
              <input id="tf-adresse" value={neu} onChange={(e) => setNeu(e.target.value)} className="h-9 w-48 rounded-lg border bg-background px-2" />
              <Knopf type="submit">Adresse ändern</Knopf>
            </form>
          )}
        </div>
      </div>
    </Mitte>
  )
}

function MandantAnlegen({ t }: { t: TaxForgeSteuerung }) {
  const [name, setName] = useState("")
  const [konto, setKonto] = useState("")
  const [auszuege, setAuszuege] = useState("")
  const [ablage, setAblage] = useState("")
  const [laedt, setLaedt] = useState(false)
  const [fehler, setFehler] = useState("")
  const id = name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60)
  const feld = (titel: string, wert: string, setze: (v: string) => void, platz: string) => (
    <label className="block space-y-1">
      <span className="text-muted-foreground">{titel}</span>
      <input value={wert} onChange={(e) => setze(e.target.value)} placeholder={platz} className="h-9 w-full rounded-lg border bg-background px-3" />
    </label>
  )
  return (
    <Mitte>
      <form className="w-full max-w-lg space-y-4 rounded-2xl border bg-card p-6 text-sm shadow-sm" onSubmit={async (e) => {
        e.preventDefault(); setLaedt(true); setFehler("")
        try {
          await t.mandantAnlegen(id, { name, konten: konto ? [konto.replace(/\s/g, "")] : [], auszuege, ablage })
        } catch (x) { setFehler(x instanceof Error ? x.message : String(x)) } finally { setLaedt(false) }
      }}>
        <div className="flex items-center gap-2 text-lg font-semibold"><Receipt className="size-5 text-primary" aria-hidden /> Für wen machen wir die Steuer?</div>
        <p className="text-muted-foreground">Ein Verein, du selbst oder eine Firma. Diese Angaben bleiben auf deinem Rechner. Mehr (Postfächer, Steuernummer, Regeln) ergänzt du später oder sagst es der KI.</p>
        {feld("Name", name, setName, "Kollektiv Lichtung e.V.")}
        {feld("Kontonummer oder IBAN", konto, setKonto, "DE52 …")}
        {feld("Ordner mit den Kontoauszügen", auszuege, setAuszuege, "D:\\Documents\\…\\Kontoauszüge")}
        {feld("Ordner für die Ablage", ablage, setAblage, "D:\\Documents\\…\\Steuer")}
        {fehler && <p className="text-red-600" role="alert">{fehler}</p>}
        <Hauptknopf type="submit" laedt={laedt} disabled={!id}>Anlegen</Hauptknopf>
      </form>
    </Mitte>
  )
}
