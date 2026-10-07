// Die Spielwelt, der Raum „Ich“ (DEFINITION 14.14, freigegeben von Timo am 07.10.2026):
// Herbarium am Tag, Himmel in der Nacht, dieselben sechs Formen.
//
// In der Mitte das Licht des Menschen, um ihn die sechs Lebens-Attribute an
// festen Plätzen, außen die Bereiche zwei Ebenen tief, am Rand Silhouetten im
// Nebel. Tippen auf einen Bereich führt tiefer, die Mitte zurück; jede Zahl
// erklärt sich in der Tafel daneben. Was hier steht, ordnet nur an: Formen,
// Plätze, Farben und Wörter kommen aus `spiel-welt.ts` in td-core, die Zahlen
// aus dem Spielstand.

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react"
import { ArrowLeft } from "lucide-react"
import {
  WELT_ATTRIBUTE,
  WELT_GRUND,
  WELT_RADIUS,
  bereichsKette,
  stimme as stimmeAus,
  stufenwort,
  weltAnordnung,
  weltAttribut,
  weltZurueck,
  xpFuerStufe,
  rechenweg,
  type Bereich,
  type Kaskade,
  type QuestEintrag,
  type Spielpaket,
  type Spielstand,
  type StufenStand,
  type WeltForm,
  type WeltKnoten,
} from "@trustdonation/core"
import type { SpielPerson } from "./spiel-bausteine"

type Haut = "tag" | "nacht"

/** Hell oder dunkel, wie die App gerade steht (Klasse `dark` am Dokument). */
function useHaut(): Haut {
  const lesen = (): Haut => (typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "nacht" : "tag")
  const [haut, setHaut] = useState<Haut>(lesen)
  useEffect(() => {
    const o = new MutationObserver(() => setHaut(lesen()))
    o.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => o.disconnect()
  }, [])
  return haut
}

/** Wie breit die Welt gerade gezeichnet wird; daraus folgt die Schriftgröße im Bild. */
function useBreite<T extends Element>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [breite, setBreite] = useState(640)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === "undefined") return
    const o = new ResizeObserver(([e]) => setBreite(e.contentRect.width || 640))
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return [ref, breite]
}

const R = 500
const ICH = 62
const ATTRIBUT_RADIUS = 168
const punkt = (winkel: number, r: number): [number, number] => {
  const a = ((winkel - 90) * Math.PI) / 180
  return [Math.round(Math.cos(a) * r * 10) / 10, Math.round(Math.sin(a) * r * 10) / 10]
}
const zahl = (n: number) => n.toLocaleString("de-DE")

/** Ein Zeichen der sechs Formen, um (0,0), Größe s. */
export function FormZeichen({ form, s, farbe, gefuellt = true, staerke = 2 }: { form: WeltForm; s: number; farbe: string; gefuellt?: boolean; staerke?: number }) {
  const fill = gefuellt ? farbe : "none"
  switch (form) {
    case "dreieck":
      return <path d={`M0,${-s} L${s * 0.87},${s * 0.5} L${-s * 0.87},${s * 0.5} Z`} fill={fill} stroke={farbe} strokeWidth={staerke} strokeLinejoin="round" />
    case "raute":
      return <path d={`M0,${-s} L${s * 0.72},0 L0,${s} L${-s * 0.72},0 Z`} fill={fill} stroke={farbe} strokeWidth={staerke} strokeLinejoin="round" />
    case "ring":
      return <g fill="none" stroke={farbe} strokeWidth={staerke * 1.4}><circle r={s * 0.9} />{gefuellt && <circle r={s * 0.38} fill={farbe} stroke="none" />}</g>
    case "spirale": {
      const p: string[] = []
      for (let i = 0; i <= 40; i++) {
        const t = (i / 40) * Math.PI * 3.2
        const r = (s * 0.95 * i) / 40
        p.push(`${(Math.cos(t) * r).toFixed(1)},${(Math.sin(t) * r).toFixed(1)}`)
      }
      return <polyline points={p.join(" ")} fill="none" stroke={farbe} strokeWidth={staerke * 1.5} strokeLinecap="round" />
    }
    case "paar":
      return <g fill={fill} stroke={farbe} strokeWidth={staerke}><circle cx={-s * 0.42} r={s * 0.52} /><circle cx={s * 0.42} r={s * 0.52} fillOpacity={gefuellt ? 0.7 : 0} /></g>
    case "gruppe":
      return (
        <g fill={fill} stroke={farbe} strokeWidth={staerke}>
          {[-90, 30, 150].map((w) => { const [x, y] = punkt(w + 90, s * 0.55); return <circle key={w} cx={x} cy={y} r={s * 0.36} /> })}
        </g>
      )
    default:
      return <circle r={s * 0.6} fill={fill} stroke={farbe} strokeWidth={staerke} />
  }
}

/** Ein Gefährte in der Welt: wer bestätigt hat, mit Namen, und der Bereich, in dem ihr am meisten getan habt. */
export interface WeltGefaehrte {
  id: string
  name: string
  taten: number
  zuletzt: string
  bereich?: string | null
}

/** Was in der Tafel steht: ein Attribut, ein Bereich, ein Gefährte oder das Ich. */
type Wahl = { art: "attribut"; id: string } | { art: "bereich"; knoten: WeltKnoten } | { art: "gefaehrte"; id: string } | null

/** Der Vorname zum Beschriften; ohne Namen „Jemand“. */
function kurzname(name: string): string {
  const t = name.trim()
  return t.split(/\s+/)[0] || "Jemand"
}

export interface SpielWeltProps {
  stand: Spielstand
  paketName: string
  bereiche: readonly Bereich[]
  person?: SpielPerson | null
  /** Der Raum „Netz“: dieselbe Welt ohne Attribute, die Bereiche groß (14.14). */
  netz?: boolean
  /** Was seit dem letzten Blick neu bestätigt ist (14.14, Schritt 4); die Welt zeigt, wie es fließt. */
  kaskade?: { kaskade: Kaskade; neu: readonly QuestEintrag[] } | null
  /** Der Mensch hat die Kaskade gesehen. */
  onGesehen?: () => void
  /** Wer meine Taten bestätigt hat; sie stehen an ihrem Bereich (14.14, Schritt 5). */
  gefaehrten?: readonly WeltGefaehrte[]
  /** Die Namen der erreichten Erfolge; je einer ist ein Zeichen im Band am Kranz. */
  erfolge?: readonly string[]
}

/** Ein Schritt der Kaskade, an seinem Ort in der Welt. */
type KaskadenSchrittBild =
  | { art: "bereich"; id: string; name: string; x: number; y: number; plus: number; von: [number, number] | null; zuIch: [number, number] | null }
  | { art: "attribut"; id: string; name: string; x: number; y: number; plus: number; von: [number, number]; farbe: string; wortAlt: string; wortNeu: string; stufeAlt: number; stufeNeu: number }
  | { art: "neu"; id: string; name: string; x: number; y: number }

const TAKT = 650

function wenigerBewegung(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export function SpielWelt({ stand, paketName, bereiche, person, netz = false, kaskade = null, onGesehen, gefaehrten = [], erfolge = [] }: SpielWeltProps) {
  const haut = useHaut()
  const g = WELT_GRUND[haut]
  const [ref, breite] = useBreite<HTMLDivElement>()
  const [fokus, setFokus] = useState<string | null>(null)
  const [wahl, setWahl] = useState<Wahl>(null)
  const paket = useMemo<Spielpaket>(() => ({ id: "welt", name: paketName, bereiche, attribute: [] }), [paketName, bereiche])
  const anordnung = useMemo(() => weltAnordnung(paket, stand.bereiche, fokus), [paket, stand.bereiche, fokus])
  const stimme = useMemo(() => stimmeAus(stand), [stand])
  const ids = useId().replace(/[^a-z0-9]/gi, "")
  // Die Schrift im Bild bleibt auf jedem Schirm um 12 bis 14 Pixel.
  const massstab = Math.max(0.3, breite / (2 * R))
  const schrift = Math.min(30, 13 / massstab)
  const schmal = breite < 520

  const leben = stand.leben
  // Im Netz fehlen die Attribute; die Ebenen rücken nach innen und haben mehr Platz.
  const kranzR = (netz ? 0.2 : WELT_RADIUS.kranz) * R
  const abstand = (k: { ebene: 1 | 2; radius: number }) => (netz ? (k.ebene === 1 ? 0.45 : 0.82) : k.radius) * R
  const summe = leben.attribute.reduce((s, a) => s + a.stand.xp, 0)
  const tiefer = (k: WeltKnoten) => { if (k.tiefer && k.zustand === "gelebt") { setFokus(k.id); setWahl(null) } else setWahl({ art: "bereich", knoten: k }) }
  const taste = (f: () => void) => (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f() } }
  const zurueck = () => { setFokus(weltZurueck(paket, fokus)); setWahl(null) }

  // Die Kaskade (14.14, Schritt 4): von unten nach oben, Schritt für Schritt; Antippen springt ans Ende.
  const zeigtKaskade = Boolean(kaskade && !anordnung.mitte && !netz)
  const schritte = useMemo<KaskadenSchrittBild[]>(() => {
    if (!kaskade || anordnung.mitte || netz) return []
    const je = new Map(anordnung.knoten.map((k) => [k.id, k]))
    const aus: KaskadenSchrittBild[] = []
    // Der Weg des Lichts: vom Zweig zum Ast, vom Ast in das Bild in der Mitte, von dort in die Attribute.
    let letzte: { id: string; x: number; y: number } | null = null
    for (const b of kaskade.kaskade.bereiche) {
      const k = je.get(b.id)
      if (!k) continue
      const [x, y] = punkt(k.winkel, abstand(k))
      const von: [number, number] | null = letzte && je.get(letzte.id)?.eltern === k.id ? [letzte.x, letzte.y] : null
      const zuIch: [number, number] | null = k.ebene === 1 ? punkt(k.winkel, ICH + 10) : null
      aus.push({ art: "bereich", id: k.id, name: k.name, x, y, plus: b.plus, von, zuIch })
      letzte = { id: k.id, x, y }
    }
    for (const s of kaskade.kaskade.leben) {
      const w = weltAttribut(s.id, s.name)
      const [x, y] = punkt(w.winkel, ATTRIBUT_RADIUS)
      aus.push({
        art: "attribut", id: s.id, name: s.name, x, y, plus: s.plus, von: punkt(w.winkel, ICH + 10), farbe: w.farbe[haut],
        wortAlt: stufenwort(s.id, s.vorher.stufe), wortNeu: stufenwort(s.id, s.nachher.stufe), stufeAlt: s.vorher.stufe, stufeNeu: s.nachher.stufe,
      })
    }
    const erstmals = new Set(kaskade.kaskade.erstmals)
    for (const k of anordnung.knoten) {
      if (k.zustand === "silhouette" && k.eltern && erstmals.has(k.eltern)) {
        const [x, y] = punkt(k.winkel, abstand(k))
        aus.push({ art: "neu", id: k.id, name: k.name, x, y })
      }
    }
    return aus
  }, [kaskade, anordnung, netz, haut]) // eslint-disable-line react-hooks/exhaustive-deps
  // Die Gefährten an ihrem Bereich; liegt er tiefer, als die Welt zeigt, am nächsten sichtbaren Oberbereich.
  const gefaehrtenBild = useMemo(() => {
    const je = new Map(anordnung.knoten.map((k) => [k.id, k]))
    const proKnoten = new Map<string, number>()
    const aus: { g: WeltGefaehrte; x: number; y: number }[] = []
    for (const g of gefaehrten) {
      if (!g.bereich) continue
      const ort = bereichsKette(paket, g.bereich).map((id) => je.get(id)).find((k) => k && k.zustand === "gelebt")
      if (!ort) continue
      const n = proKnoten.get(ort.id) ?? 0
      if (n >= 3) continue
      proKnoten.set(ort.id, n + 1)
      // Waagrecht neben dem Knoten, leicht darüber: Unter ihm steht sein Name, außen liegt der Nebel (Prüfung vom 07.10.2026).
      // Der Abstand folgt der Trefferfläche des Knotens (max(26, r + 14)) plus der eigenen (20) und etwas Luft.
      const r = ort.zustand === "gelebt" ? 7 + Math.min(14, ort.stand.stufe * 1.4) : 6
      const [kx, ky] = punkt(ort.winkel, abstand(ort))
      const aussen = kx >= 0 ? 1 : -1
      const seite = n % 2 ? -aussen : aussen
      const versatz = Math.max(26, r + 14) + 20 + 8 + Math.floor(n / 2) * 30
      aus.push({ g, x: kx + seite * versatz, y: ky - 6 })
    }
    return aus
  }, [gefaehrten, anordnung, paket, netz]) // eslint-disable-line react-hooks/exhaustive-deps

  const [schritt, setSchritt] = useState(0)
  useEffect(() => {
    if (!zeigtKaskade) return
    if (wenigerBewegung()) { setSchritt(schritte.length); return }
    setSchritt(0)
    const uhr = setInterval(() => setSchritt((s) => { if (s >= schritte.length) { clearInterval(uhr); return s } return s + 1 }), TAKT)
    return () => clearInterval(uhr)
  }, [zeigtKaskade, schritte.length])
  const kaskadeFertig = schritt >= schritte.length
  const funke = haut === "tag" ? "#B7791F" : "#F3D27A"

  const sterne = useMemo(() => staubAus(ids.length + 7), [ids])
  const nebelId = `nebel-${ids}`
  const glanzId = `glanz-${ids}`
  const bildId = `bild-${ids}`

  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      <div ref={ref} className="relative mx-auto aspect-square w-full max-w-[640px] overflow-hidden rounded-[2rem]" style={{ background: g.grund }}>
        <svg viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`} className="h-full w-full" role="group" aria-label={`${netz ? "Dein Netz" : "Deine Welt"}: ${anordnung.mitte ? anordnung.mitte.name : netz ? paketName : "dein Leben"}`}>
          <defs>
            <radialGradient id={nebelId}>
              <stop offset="0.9" stopColor={g.grund} stopOpacity="0" />
              <stop offset="1" stopColor={g.grund} stopOpacity="0.95" />
            </radialGradient>
            <filter id={glanzId} x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="5" /></filter>
            <clipPath id={bildId}><circle r={ICH - 6} /></clipPath>
          </defs>

          {/* Grund: Jahresringe auf Papier, oder Sternenstaub in der Nacht */}
          {haut === "tag"
            ? [120, 220, 330, 440].map((r) => <circle key={r} r={r} fill="none" stroke="#E4D9C2" strokeWidth={1.2} />)
            : sterne.map((s, i) => <circle key={i} cx={s[0]} cy={s[1]} r={s[2]} fill="#F3EBDD" opacity={s[3]} />)}

          {/* Der Kranz, aus dem die Bereiche wachsen: eine Ranke am Tag, eine Bahn in der Nacht */}
          {!anordnung.mitte && <circle r={kranzR} fill="none" stroke={g.tinte} strokeOpacity={haut === "tag" ? 0.3 : 0.18} strokeWidth={haut === "tag" ? 2.5 : 1.2} strokeDasharray={haut === "tag" ? "18 6 4 6" : "2 8"} />}

          {/* Zweige oder Sternketten zu den Bereichen */}
          {anordnung.knoten.map((k) => {
            const elternK = k.eltern ? anordnung.knoten.find((x) => x.id === k.eltern) : null
            // Die erste Ebene wächst aus dem Kranz außerhalb der Blüte, damit kein Zweig durch ein Attribut schneidet.
            const [x1, y1] = elternK ? punkt(elternK.winkel, abstand(elternK)) : punkt(k.winkel, kranzR)
            const [x2, y2] = punkt(k.winkel, abstand(k))
            const dicke = k.zustand === "gelebt" ? 1.5 + Math.sqrt(k.stand.xp) / 9 : 1
            if (haut === "tag") {
              const [cx, cy] = punkt((elternK?.winkel ?? k.winkel) + (k.winkel - (elternK?.winkel ?? k.winkel)) * 0.2, ((elternK ? abstand(elternK) : kranzR) + abstand(k)) / 2)
              return <path key={`l-${k.id}`} d={`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`} fill="none" stroke={g.tinte} strokeOpacity={k.zustand === "gelebt" ? 0.55 : 0.25} strokeWidth={dicke} strokeDasharray={k.zustand === "gelebt" ? undefined : "4 6"} strokeLinecap="round" />
            }
            return <line key={`l-${k.id}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={g.tinte} strokeOpacity={k.zustand === "gelebt" ? 0.4 : 0.15} strokeWidth={Math.min(4, dicke / 2)} strokeDasharray={k.zustand === "gelebt" ? undefined : "3 6"} />
          })}

          {/* Die sechs Lebens-Attribute an festen Plätzen: Blütenblätter oder Sternbilder */}
          {!anordnung.mitte && !netz && WELT_ATTRIBUTE.map((w) => {
            const a = leben.attribute.find((x) => x.id === w.id)
            const s = a?.stand ?? { stufe: 1, xp: 0 } as StufenStand
            const farbe = w.farbe[haut]
            const laenge = 40 + Math.min(70, s.stufe * 5)
            const [px, py] = punkt(w.winkel, ATTRIBUT_RADIUS)
            const gewaehlt = wahl?.art === "attribut" && wahl.id === w.id
            return (
              <g key={w.id} role="button" tabIndex={0} aria-label={`${w.name}: ${stufenwort(w.id, s.stufe)}, Stufe ${s.stufe}, ${zahl(s.xp)} XP`}
                onClick={() => setWahl({ art: "attribut", id: w.id })} onKeyDown={taste(() => setWahl({ art: "attribut", id: w.id }))}
                className="cursor-pointer outline-none [&:focus-visible>circle.fokus]:opacity-100">
                {/* Eine unsichtbare Trefferfläche, groß genug für den Daumen. */}
                <circle cx={px} cy={py + 14} r={48} fill="transparent" />
                {haut === "tag"
                  ? <path d={blatt(w.winkel, ICH + 8, ICH + 8 + laenge + 40)} fill={farbe} fillOpacity={gewaehlt ? 0.32 : 0.16} stroke={farbe} strokeWidth={1.5} />
                  : sternbild(w.winkel, s.stufe, farbe, glanzId)}
                <circle className="fokus" cx={px} cy={py} r={38} fill="none" stroke={farbe} strokeWidth={2} opacity={gewaehlt ? 1 : 0} />
                <g transform={`translate(${px} ${py})`}>
                  {haut === "nacht" && <circle r={18} fill={farbe} opacity={0.35} filter={`url(#${glanzId})`} />}
                  <FormZeichen form={w.form} s={12 + Math.min(10, s.stufe / 2)} farbe={farbe} />
                </g>
                <Beschriftung x={px} y={py + 30 + schrift * 0.4} schrift={schrift} farbe={g.tinte} grund={g.grund} oben={w.name} unten={stufenwort(w.id, s.stufe)} />
              </g>
            )
          })}

          {/* Die Bereiche: Knospen und Blätter, oder Sterne */}
          {anordnung.knoten.map((k) => {
            const [x, y] = punkt(k.winkel, abstand(k))
            const r = k.zustand === "gelebt" ? 7 + Math.min(14, k.stand.stufe * 1.4) : 6
            const gewaehlt = wahl?.art === "bereich" && wahl.knoten.id === k.id
            const zeigeName = k.ebene === 1 || !schmal || gewaehlt
            return (
              <g key={k.id} role="button" tabIndex={0}
                aria-label={k.zustand === "gelebt" ? `${k.name}, Stufe ${k.stand.stufe}, ${zahl(k.stand.xp)} XP${k.tiefer ? ", tiefer gehen" : ""}` : `${k.name}, noch unentdeckt`}
                onClick={() => tiefer(k)} onKeyDown={taste(() => tiefer(k))} className="cursor-pointer outline-none [&:focus-visible>circle.fokus]:opacity-100">
                <circle cx={x} cy={y} r={Math.max(26, r + 14)} fill="transparent" />
                <circle className="fokus" cx={x} cy={y} r={r + 10} fill="none" stroke={g.tinte} strokeWidth={2} opacity={gewaehlt ? 0.8 : 0} />
                {k.zustand === "gelebt"
                  ? haut === "tag"
                    ? <g transform={`translate(${x} ${y})`}>{blaetter(k.stand.stufe, r, k.winkel)}<circle r={r * 0.55} fill="#F7F2E6" stroke={g.tinte} strokeWidth={1.5} /></g>
                    : <g transform={`translate(${x} ${y})`}><circle r={r * 1.4} fill="#F3EBDD" opacity={0.25} filter={`url(#${glanzId})`} /><circle r={r * 0.55} fill="#F3EBDD" /></g>
                  : <circle cx={x} cy={y} r={r} fill="none" stroke={g.leise} strokeWidth={1.5} strokeDasharray="3 4" opacity={0.75} />}
                {zeigeName && (
                  <Beschriftung x={x} y={y + r + 8 + schrift * 0.6} schrift={schrift * (k.ebene === 1 ? 1 : 0.9)} farbe={k.zustand === "gelebt" ? g.tinte : g.leise} grund={g.grund}
                    oben={k.name} unten={k.zustand === "gelebt" ? `Stufe ${k.stand.stufe}` : "unentdeckt"} leise={k.zustand !== "gelebt"} />
                )}
              </g>
            )
          })}

          {/* Die Gefährten: Vögel an den Zweigen am Tag, kleine Sterne in der Nacht */}
          {gefaehrtenBild.map(({ g: ge, x, y }) => {
            const gewaehlt = wahl?.art === "gefaehrte" && wahl.id === ge.id
            return (
              <g key={`g-${ge.id}`} role="button" tabIndex={0} aria-label={`${ge.name.trim() || "Jemand"}, ${ge.taten === 1 ? "eine gemeinsame Tat" : `${ge.taten} gemeinsame Taten`}`}
                onClick={() => setWahl({ art: "gefaehrte", id: ge.id })} onKeyDown={taste(() => setWahl({ art: "gefaehrte", id: ge.id }))}
                className="cursor-pointer outline-none [&:focus-visible>circle.fokus]:opacity-100">
                <circle cx={x} cy={y} r={20} fill="transparent" />
                <circle className="fokus" cx={x} cy={y} r={15} fill="none" stroke={g.tinte} strokeWidth={1.5} opacity={gewaehlt ? 0.8 : 0} />
                {haut === "tag"
                  ? <path d={`M${x - 9},${y} Q${x - 4.5},${y - 7} ${x},${y} Q${x + 4.5},${y - 7} ${x + 9},${y}`} fill="none" stroke={g.tinte} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
                  : <g><circle cx={x} cy={y} r={7} fill="#F3EBDD" opacity={0.3} filter={`url(#${glanzId})`} /><circle cx={x} cy={y} r={2.8} fill="#F3EBDD" /></g>}
                <text x={x} y={y - 11} textAnchor="middle" fontSize={schrift * 0.72} fill={g.leise} stroke={g.grund} strokeWidth={schrift * 0.25} paintOrder="stroke">{kurzname(ge.name)}</text>
              </g>
            )
          })}

          {/* Die Kaskade: Funken, Linien und Marken, Schritt für Schritt */}
          {zeigtKaskade && (
            <g aria-hidden pointerEvents="none">
              <style>{`
                @keyframes tdFunke { from { opacity: 0; transform: scale(0.3) } to { opacity: 1; transform: scale(1) } }
                @keyframes tdLinie { from { stroke-dashoffset: 600 } to { stroke-dashoffset: 0 } }
                @keyframes tdMarke { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: translateY(0) } }
                @keyframes tdPuls { 0%, 100% { opacity: 0.35 } 50% { opacity: 1 } }
                .td-funke { transform-box: fill-box; transform-origin: center; animation: tdFunke 420ms ease-out both }
                .td-linie { stroke-dasharray: 600; animation: tdLinie 520ms ease-out both }
                .td-marke { transform-box: fill-box; animation: tdMarke 420ms ease-out both }
                .td-puls { animation: tdPuls 1400ms ease-in-out infinite }
                @media (prefers-reduced-motion: reduce) { .td-funke, .td-linie, .td-marke, .td-puls { animation: none } }
              `}</style>
              {schritte.slice(0, schritt).map((s) => {
                if (s.art === "neu") {
                  return <circle key={`k-${s.id}`} className="td-puls" cx={s.x} cy={s.y} r={14} fill="none" stroke={funke} strokeWidth={2.5} />
                }
                const farbe = s.art === "attribut" ? s.farbe : funke
                return (
                  <g key={`k-${s.id}`}>
                    {s.von && <line className="td-linie" x1={s.von[0]} y1={s.von[1]} x2={s.x} y2={s.y} stroke={farbe} strokeWidth={4} strokeLinecap="round" opacity={0.85} />}
                    {s.art === "bereich" && s.zuIch && <line className="td-linie" x1={s.x} y1={s.y} x2={s.zuIch[0]} y2={s.zuIch[1]} stroke={farbe} strokeWidth={4} strokeLinecap="round" opacity={0.85} />}
                    <circle className="td-funke" cx={s.x} cy={s.y} r={s.art === "attribut" ? 30 : 22} fill={farbe} opacity={0.28} filter={`url(#${glanzId})`} />
                    <circle className="td-funke" cx={s.x} cy={s.y} r={s.art === "attribut" ? 26 : 16} fill="none" stroke={farbe} strokeWidth={3} />
                    <text className="td-marke" x={s.x} y={s.y - (s.art === "attribut" ? 40 : 30)} textAnchor="middle" fontSize={schrift * 1.05} fontWeight={700}
                      fill={farbe} stroke={g.grund} strokeWidth={schrift * 0.35} paintOrder="stroke">+{zahl(s.plus)}</text>
                  </g>
                )
              })}
            </g>
          )}

          {/* Der Nebel am Rand */}
          <circle r={R} fill={`url(#${nebelId})`} pointerEvents="none" />

          {/* Solange die Kaskade läuft, springt ein Tipp ans Ende. */}
          {zeigtKaskade && !kaskadeFertig && (
            <rect x={-R} y={-R} width={2 * R} height={2 * R} fill="transparent" role="button" tabIndex={0} aria-label="Alles zeigen"
              onClick={() => setSchritt(schritte.length)} onKeyDown={taste(() => setSchritt(schritte.length))} className="cursor-pointer outline-none" />
          )}

          {/* Die Mitte: das Licht des Menschen, oder der Bereich, in dem man steht */}
          {netz && !anordnung.mitte
            ? (
              <g aria-hidden>
                <circle r={ICH} fill={haut === "tag" ? "#FFFDF7" : "#18263F"} stroke={g.tinte} strokeOpacity={0.4} strokeWidth={2} />
                <text textAnchor="middle" y={-2} fontSize={schrift * 1.15} fontWeight={600} fill={g.tinte}>{paketName}</text>
                <text textAnchor="middle" y={schrift * 1.1} fontSize={schrift * 0.85} fill={g.leise}>Stufe {stand.gesamt.stufe}</text>
              </g>
            )
            : anordnung.mitte
            ? (
              <g role="button" tabIndex={0} aria-label={`Zurück aus ${anordnung.mitte.name}`} onClick={zurueck} onKeyDown={taste(zurueck)} className="cursor-pointer outline-none">
                <circle r={ICH} fill={haut === "tag" ? "#FFFDF7" : "#18263F"} stroke={g.tinte} strokeOpacity={0.4} strokeWidth={2} />
                <text textAnchor="middle" y={-4} fontSize={schrift * 1.15} fontWeight={600} fill={g.tinte}>{anordnung.mitte.name}</text>
                <text textAnchor="middle" y={schrift * 1.1} fontSize={schrift * 0.85} fill={g.leise}>Stufe {anordnung.mitte.stand.stufe} · zurück</text>
              </g>
            )
            : (
              <g role="button" tabIndex={0} aria-label={`Du: Stufe ${leben.gesamt.stufe} im Leben`} onClick={() => setWahl(null)} onKeyDown={taste(() => setWahl(null))} className="cursor-pointer outline-none">
                {aura(leben.attribute, summe, haut)}
                {band(erfolge.length, haut)}
                <circle r={ICH - 4} fill={haut === "tag" ? "#FFFDF7" : "#18263F"} />
                {person?.bild
                  ? <image href={person.bild} x={-(ICH - 6)} y={-(ICH - 6)} width={2 * (ICH - 6)} height={2 * (ICH - 6)} clipPath={`url(#${bildId})`} preserveAspectRatio="xMidYMid slice" />
                  : <text textAnchor="middle" dominantBaseline="central" fontSize={44} fontWeight={600} fill={g.tinte}>{anfang(person?.name)}</text>}
              </g>
            )}
        </svg>
        {anordnung.mitte && (
          <button type="button" onClick={zurueck} className="absolute left-3 top-3 flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium shadow-sm"
            style={{ background: g.grund, color: g.tinte, boxShadow: `0 0 0 1px ${g.leise}55` }}>
            <ArrowLeft className="h-4 w-4" aria-hidden /> Zurück
          </button>
        )}
      </div>

      {zeigtKaskade && kaskade
        ? <KaskadenTafel kaskade={kaskade.kaskade} neu={kaskade.neu} schritte={schritte} schritt={schritt} haut={haut}
            onAlles={() => setSchritt(schritte.length)} onFertig={() => onGesehen?.()} />
        : <Tafel stand={stand} wahl={wahl} stimme={stimme} person={person} fokusName={anordnung.mitte?.name ?? null} haut={haut} erfolge={erfolge} gefaehrten={gefaehrten} />}
    </div>
  )
}

/** Die Tafel neben der Welt: was gewählt ist, mit Zahl und Rechenweg (Regel „jede Zahl erklärt sich“). */
function Tafel({ stand, wahl: gewaehlt, stimme, person, fokusName, haut, erfolge, gefaehrten }: { stand: Spielstand; wahl: Wahl; stimme: string; person?: SpielPerson | null; fokusName: string | null; haut: Haut; erfolge: readonly string[]; gefaehrten: readonly WeltGefaehrte[] }) {
  // Ist ein gewählter Gefährte nicht mehr da (neue Daten), zeigt die Tafel das Ich statt nichts.
  const wahl = gewaehlt?.art === "gefaehrte" && !gefaehrten.some((x) => x.id === gewaehlt.id) ? null : gewaehlt
  const leben = stand.leben.gesamt
  let inhalt: ReactNode
  if (wahl?.art === "attribut") {
    const w = weltAttribut(wahl.id)
    const s = stand.leben.attribute.find((a) => a.id === wahl.id)?.stand
    inhalt = s && (
      <>
        <p className="flex items-center gap-2 text-lg font-semibold">
          <svg viewBox="-16 -16 32 32" className="h-6 w-6" aria-hidden><FormZeichen form={w.form} s={11} farbe={w.farbe[haut]} /></svg>
          {w.name}: {stufenwort(w.id, s.stufe)}
        </p>
        <Zahlen s={s} />
        <p className="text-sm text-muted-foreground">Jede bestätigte Tat bringt {w.name} ihren Anteil: 10 × Stunden × {anteilName(w.id)}.</p>
      </>
    )
  } else if (wahl?.art === "gefaehrte") {
    // Aus der aktuellen Liste: Treffen die Namen später ein, zeigt die Tafel sie (Prüfung vom 07.10.2026).
    const ge = gefaehrten.find((x) => x.id === wahl.id)
    inhalt = ge && (
      <>
        <p className="text-lg font-semibold">{ge.name.trim() || "Jemand"}</p>
        <p className="text-sm">{ge.taten === 1 ? "Eine gemeinsame Tat" : `${ge.taten} gemeinsame Taten`}, von {ge.name.trim() || "jemandem"} bestätigt.</p>
        <p className="text-sm text-muted-foreground">Zuletzt: {ge.zuletzt}</p>
      </>
    )
  } else if (wahl?.art === "bereich") {
    const k = wahl.knoten
    inhalt = k.zustand === "gelebt"
      ? <><p className="text-lg font-semibold">{k.name}</p><Zahlen s={k.stand} />{k.tiefer && <p className="text-sm text-muted-foreground">Tippe auf {k.name} in der Welt, um tiefer zu gehen.</p>}</>
      : <><p className="text-lg font-semibold">{k.name}</p><p className="text-sm text-muted-foreground">Noch unentdeckt. Eine bestätigte Tat in {k.name} öffnet ihn, und dahinter wartet mehr.</p></>
  } else {
    inhalt = (
      <>
        <p className="text-lg font-semibold">{person?.name ?? "Du"}{fokusName ? ` · ${fokusName}` : ""}</p>
        <p className="text-sm">Stufe <strong>{leben.stufe}</strong> im Leben, {zahl(leben.xp)} XP.</p>
        <p className="text-sm text-muted-foreground">Noch {zahl(xpFuerStufe(leben.stufe + 1) - leben.xp)} XP bis Stufe {leben.stufe + 1}.</p>
        {stimme && <p className="rounded-2xl bg-muted/50 px-4 py-3 text-sm italic">„{stimme}“</p>}
        {erfolge.length > 0 && (
          <p className="text-sm">
            {erfolge.length > BAND_HOECHSTENS ? `Dein Band zeigt ${BAND_HOECHSTENS} von ${erfolge.length} Zeichen` : `Dein Band trägt ${erfolge.length === 1 ? "ein Zeichen" : `${erfolge.length} Zeichen`}`}: {erfolge.join(", ")}.
          </p>
        )}
        <p className="text-sm text-muted-foreground">Tippe auf ein Blatt oder einen Stern, um zu sehen, woraus es wächst.</p>
      </>
    )
  }
  return (
    <aside aria-live="polite" className="flex w-full flex-col gap-3 rounded-[1.5rem] bg-card p-5 shadow-sm ring-1 ring-black/5 lg:w-80 lg:self-start dark:ring-white/10">
      {inhalt}
    </aside>
  )
}

/** Die Tafel während der Kaskade: welche Tat, ihr Rechenweg, und was gewachsen ist, im Takt der Welt. */
function KaskadenTafel({ kaskade, neu, schritte, schritt, haut, onAlles, onFertig }: {
  kaskade: Kaskade; neu: readonly QuestEintrag[]; schritte: readonly KaskadenSchrittBild[]; schritt: number; haut: Haut; onAlles: () => void; onFertig: () => void
}) {
  const fertig = schritt >= schritte.length
  const gezeigt = schritte.slice(0, schritt)
  const lebenAuf = kaskade.gesamt.nachher.stufe > kaskade.gesamt.vorher.stufe
  return (
    <aside aria-live="polite" aria-label="Neu bestätigt" className="flex w-full flex-col gap-3 rounded-[1.5rem] bg-card p-5 shadow-sm ring-1 ring-black/5 lg:w-80 lg:self-start dark:ring-white/10">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Neu bestätigt</p>
      <ul className="flex flex-col gap-2">
        {neu.map((q) => (
          <li key={q.teilnahme.id}>
            <p className="font-semibold">{q.quest.titel}</p>
            {q.wertung && <p className="text-xs text-muted-foreground">{rechenweg(q.wertung)}</p>}
          </li>
        ))}
      </ul>
      <ul className="flex flex-col gap-1.5 text-sm">
        {gezeigt.map((s) => (
          <li key={s.id} className="flex items-center gap-2">
            {s.art === "attribut"
              ? <svg viewBox="-12 -12 24 24" className="h-4 w-4 shrink-0" aria-hidden><FormZeichen form={weltAttribut(s.id).form} s={9} farbe={weltAttribut(s.id).farbe[haut]} /></svg>
              : <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-foreground/60" />}
            {s.art === "neu"
              ? <span><strong>{s.name}</strong> tritt aus dem Nebel</span>
              : s.art === "attribut" && s.stufeNeu > s.stufeAlt
                ? <span><strong>{s.name}</strong> +{zahl(s.plus)} · steigt auf Stufe {s.stufeNeu}{s.wortNeu !== s.wortAlt ? `: jetzt ${s.wortNeu}` : ""}</span>
                : <span><strong>{s.name}</strong> +{zahl(s.plus)}</span>}
          </li>
        ))}
      </ul>
      {fertig && (
        <p className="rounded-2xl bg-muted/50 px-4 py-3 text-sm">
          {lebenAuf ? <>Stufe <strong>{kaskade.gesamt.nachher.stufe}</strong> im Leben. </> : null}
          +{zahl(kaskade.gesamt.plus)} XP für dein Leben.
        </p>
      )}
      <button type="button" onClick={fertig ? onFertig : onAlles}
        className="min-h-11 rounded-full bg-foreground px-5 text-sm font-semibold text-background hover:opacity-90">
        {fertig ? "Weiter" : "Alles zeigen"}
      </button>
    </aside>
  )
}

/** XP, Stufe und der Weg zur nächsten, mit der Schwelle aus `xpFuerStufe`. */
function Zahlen({ s }: { s: StufenStand }) {
  const naechste = xpFuerStufe(s.stufe + 1)
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <p>Stufe <strong>{s.stufe}</strong> · {zahl(s.xp)} XP</p>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="bis zur nächsten Stufe" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(s.anteil * 100)}>
        <div className="h-full rounded-full bg-foreground/70" style={{ width: `${Math.round(s.anteil * 100)}%` }} />
      </div>
      <p className="text-xs text-muted-foreground">Stufe {s.stufe + 1} beginnt bei {zahl(naechste)} XP: 100 × {s.stufe}^1,6. Noch {zahl(naechste - s.xp)}.</p>
    </div>
  )
}

function anteilName(id: string): string {
  return ({ koerper: "Körperwert K", geist: "Geistwert G", soziales: "Sozialwert S mit anderen", gemeinschaft: "Sozialwert S, wenn du die Gruppe trägst", seele: "Innenwert I, wenn die Tat die Seele nährt", bewusstsein: "Innenwert I, wenn sie das Bewusstsein schärft" } as Record<string, string>)[id] ?? "Anteil"
}

function Beschriftung({ x, y, schrift, farbe, grund, oben, unten, leise }: { x: number; y: number; schrift: number; farbe: string; grund: string; oben: string; unten: string; leise?: boolean }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={schrift} fill={farbe} stroke={grund} strokeWidth={schrift * 0.35} paintOrder="stroke" strokeLinejoin="round" fontStyle={leise ? "italic" : undefined}>
      <tspan x={x} fontWeight={600}>{oben}</tspan>
      <tspan x={x} dy={schrift * 1.15} fontSize={schrift * 0.85} opacity={0.8}>{unten}</tspan>
    </text>
  )
}

/** Ein Blütenblatt vom inneren Rand bis zur Spitze, entlang des Winkels. */
function blatt(winkel: number, innen: number, aussen: number): string {
  const [x0, y0] = punkt(winkel, innen)
  const [x1, y1] = punkt(winkel, aussen)
  const [lx, ly] = punkt(winkel - 16, (innen + aussen) / 2)
  const [rx, ry] = punkt(winkel + 16, (innen + aussen) / 2)
  return `M${x0},${y0} Q${lx},${ly} ${x1},${y1} Q${rx},${ry} ${x0},${y0} Z`
}

/** Ein Sternbild: der Hauptstern am Platz, dazu ein Stern je erreichtem Stufenwort, als Bogen außen herum. */
function sternbild(winkel: number, stufe: number, farbe: string, glanz: string) {
  const zahlSterne = 1 + [5, 10, 20, 35].filter((g) => stufe >= g).length
  const punkte = Array.from({ length: zahlSterne }, (_, i) => punkt(winkel - 15 + (30 * i) / Math.max(1, zahlSterne - 1), ATTRIBUT_RADIUS + 44 + (i % 2) * 12))
  return (
    <g>
      <polyline points={[punkt(winkel, ATTRIBUT_RADIUS), ...punkte].map((p) => p.join(",")).join(" ")} fill="none" stroke={farbe} strokeOpacity={0.5} strokeWidth={1.5} />
      {punkte.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={6} fill={farbe} opacity={0.35} filter={`url(#${glanz})`} /><circle cx={x} cy={y} r={2.6} fill={farbe} /></g>)}
    </g>
  )
}

/** Blätter um einen gelebten Bereich, eines je Stufe bis sieben. */
function blaetter(stufe: number, r: number, winkel: number) {
  const n = Math.min(7, Math.max(1, stufe))
  return Array.from({ length: n }, (_, i) => {
    const w = winkel - 70 + (140 * (i + 0.5)) / n
    const [x, y] = punkt(w, r * 0.9)
    return <ellipse key={i} cx={x} cy={y} rx={r * 0.55} ry={r * 0.26} transform={`rotate(${w - 90} ${x} ${y})`} fill="#3D7A45" fillOpacity={0.55} stroke="#2B3326" strokeOpacity={0.35} strokeWidth={0.8} />
  })
}

const BAND_HOECHSTENS = 12

/** Das Band: je erreichtem Erfolg ein gesticktes Zeichen unten am Kranz, höchstens zwölf. */
function band(anzahl: number, haut: Haut) {
  const n = Math.min(BAND_HOECHSTENS, anzahl)
  if (!n) return null
  const g = WELT_GRUND[haut]
  return Array.from({ length: n }, (_, i) => {
    const [x, y] = punkt(180 + (i - (n - 1) / 2) * 13, ICH + 4)
    return <path key={i} d={`M${x},${y - 5.5} L${x + 4},${y} L${x},${y + 5.5} L${x - 4},${y} Z`} fill={g.tinte} stroke={haut === "tag" ? "#FFFDF7" : "#18263F"} strokeWidth={1.5} />
  })
}

/** Der Kranz um das Ich: sechs Bögen in den Farben der Attribute, breit nach ihrem Anteil. */
function aura(attribute: Spielstand["leben"]["attribute"], summe: number, haut: Haut) {
  if (summe <= 0) return <circle r={ICH + 4} fill="none" stroke={WELT_GRUND[haut].leise} strokeWidth={6} strokeOpacity={0.4} />
  let start = 0
  return WELT_ATTRIBUTE.map((w) => {
    const xp = attribute.find((a) => a.id === w.id)?.stand.xp ?? 0
    const bogen = (360 * xp) / summe
    const von = start
    start += bogen
    if (bogen <= 0.5) return null
    const [x1, y1] = punkt(von + 1, ICH + 4)
    const [x2, y2] = punkt(von + bogen - 1, ICH + 4)
    return <path key={w.id} d={`M${x1},${y1} A${ICH + 4},${ICH + 4} 0 ${bogen > 180 ? 1 : 0} 1 ${x2},${y2}`} fill="none" stroke={w.farbe[haut]} strokeWidth={9} strokeLinecap="round" />
  })
}

function anfang(name: string | null | undefined): string {
  return (name ?? "").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?"
}

/** Sternenstaub: feste Punkte, damit der Himmel bei jedem Öffnen derselbe ist. */
function staubAus(saat: number): [number, number, number, number][] {
  let z = saat * 9301 + 49297
  const zufall = () => { z = (z * 9301 + 49297) % 233280; return z / 233280 }
  return Array.from({ length: 70 }, () => {
    const w = zufall() * 360
    const r = 90 + zufall() * 400
    const [x, y] = punkt(w, r)
    return [x, y, 0.6 + zufall() * 1.4, 0.15 + zufall() * 0.45]
  })
}
