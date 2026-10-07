// Die Bausteine des Real Life Game (DEFINITION 14.8 bis 14.12): Quest-Log,
// Skilltree, Charakter, Erfolge. Das Fenster des HUD zeigt sie als Reiter,
// das Gamification Dashboard als Karten; beide aus dieser einen Datei. Gerechnet wird in
// td-core, hier wird nur gezeigt.

import { useId, useState, type ReactNode } from "react"
import { Hourglass, UserRound } from "lucide-react"
import { DEFAULT_ICON, iconToDataUrl, resolveIcon } from "@real-life-stack/toolkit"
import {
  ERFOLG_SYMBOL, itemPlatzName, items, itemStufe, itemVon, questLog,
  type Bereich, type Erfolg, type ErfolgsStand, type Item, type QuestEintrag, type Spielstand, type StufenStand,
} from "@trustdonation/core"
import { ItemZeichen } from "./spiel-symbol"

/** Bild und Name aus dem Profil, für den Charakter. */
export interface SpielPerson {
  name: string | null
  bild: string | null
}

export const STAND_NAME: Record<QuestEintrag["stand"], string> = {
  beobachtet: "beobachtet",
  angenommen: "angenommen",
  gemeldet: "wartet auf Bestätigung",
  bestaetigt: "bestätigt",
}


/** Was ein Erfolg an Item bringt, auch solange er offen ist (14.11, Regel 4). */
function Bringt({ erfolg, eigeneItems }: { erfolg: Erfolg; eigeneItems?: readonly Item[] }) {
  const item = itemVon(erfolg, eigeneItems)
  if (!item) return null
  if (item === "unbekannt") return <span className="mt-1 block text-xs text-muted-foreground">Item unbekannt</span>
  return (
    <span className="mt-1 flex items-center gap-1.5 text-xs">
      <ItemZeichen item={item} /> <span>bringt: <span className="font-medium">{item.name}</span> · {itemStufe(item).name}</span>
    </span>
  )
}

/** Das Symbol eines Erfolgs aus Antons Symbol-Register; unbekannt zeigt die Medaille. */
export function Abzeichen({ erfolg, erreicht, gross }: { erfolg: Erfolg; erreicht: boolean; gross?: boolean }) {
  const icon = resolveIcon(erfolg.symbol) ?? resolveIcon(ERFOLG_SYMBOL) ?? DEFAULT_ICON
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full ${gross ? "h-14 w-14" : "h-10 w-10"} ${erreicht ? "bg-gradient-to-br from-amber-200 to-orange-300 ring-2 ring-amber-500/60 dark:from-amber-300 dark:to-orange-400" : "bg-muted opacity-60"}`}>
      <img src={iconToDataUrl(icon, erreicht ? "#7c2d12" : "#78716c")} alt="" className={gross ? "h-7 w-7" : "h-5 w-5"} />
    </span>
  )
}

export function ErfolgsListe({ erfolge, eigeneItems }: { erfolge: readonly ErfolgsStand[]; eigeneItems?: readonly Item[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {erfolge.map(({ erfolg, erreicht, ist, soll, unbekannt }) => (
        <li key={`${erfolg.id}@${erfolg.version}`} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${erreicht ? "bg-amber-50 dark:bg-amber-950/40" : "bg-muted/40"}`}>
          <Abzeichen erfolg={erfolg} erreicht={erreicht} />
          <span className="min-w-0 flex-1">
            <span className={`block truncate font-medium ${erreicht ? "" : "text-muted-foreground"}`}>{erfolg.name}</span>
            <span className="block text-xs text-muted-foreground">{unbekannt ? "Bedingung unbekannt" : erfolg.beschreibung}</span>
            <Bringt erfolg={erfolg} eigeneItems={eigeneItems} />
          </span>
          <span className="shrink-0 text-xs text-muted-foreground">{erreicht ? "erreicht" : unbekannt ? "" : `${ist} von ${soll}`}</span>
        </li>
      ))}
    </ul>
  )
}

export function Balken({ stand, beschriftung }: { stand: StufenStand; beschriftung: string }) {
  const prozent = Math.round(stand.anteil * 100)
  return (
    <div role="progressbar" aria-label={beschriftung} aria-valuemin={0} aria-valuemax={100} aria-valuenow={prozent}
      className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
      <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-600" style={{ width: `${prozent}%` }} />
    </div>
  )
}

export function Zeile({ name, stand, eingerueckt }: { name: string; stand: StufenStand; eingerueckt?: boolean }) {
  return (
    <li className={`flex flex-col gap-1.5 ${eingerueckt ? "ml-6" : ""}`}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className={eingerueckt ? "" : "font-semibold"}>{name}</span>
        <span className="text-muted-foreground">Stufe {stand.stufe} · {stand.xp.toLocaleString("de-DE")} XP</span>
      </div>
      <Balken stand={stand} beschriftung={`${name}: Stufe ${stand.stufe}`} />
    </li>
  )
}

export function Abschnitt({ titel, children }: { titel: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h3 id={id} className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{titel}</h3>
      {children}
    </section>
  )
}

/** Das Quest-Log: offen, abgeschlossen und, wenn gewünscht, die Erfolge. */
export function QuestLogBaustein({ stand, eigeneErfolge, eigeneItems, zurQuest, mitErfolgen = true }: { stand: Spielstand; eigeneErfolge?: readonly Erfolg[]; eigeneItems?: readonly Item[]; zurQuest?: (id: string) => void; mitErfolgen?: boolean }) {
  const log = questLog(stand, eigeneErfolge)
  const liste = (eintraege: QuestEintrag[], leer: string) =>
    eintraege.length === 0 ? <p className="text-sm text-muted-foreground">{leer}</p> : (
      <ul className="flex flex-col gap-2">
        {eintraege.map((e) => (
          <li key={e.teilnahme.id}>
            <button type="button" onClick={() => zurQuest?.(e.quest.id)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl bg-muted/60 px-4 py-3 text-left hover:bg-muted">
              <span className="min-w-0">
                <span className="block truncate font-medium">{e.quest.titel}</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  {e.stand === "gemeldet" && <Hourglass className="h-3 w-3" />} {STAND_NAME[e.stand]}
                  {stand.reihen.platz[e.quest.id] && ` · Teil ${stand.reihen.platz[e.quest.id].teil} von ${stand.reihen.platz[e.quest.id].von}`}
                </span>
              </span>
              {e.wertung && <span className="shrink-0 text-sm font-semibold">{e.wertung.xp.toLocaleString("de-DE")} XP</span>}
            </button>
          </li>
        ))}
      </ul>
    )
  return (
    <div className="flex flex-col gap-6">
      <Abschnitt titel="Offen">{liste(log.offen, "Noch keine Quest angenommen. Auf der Karte findest du welche.")}</Abschnitt>
      <Abschnitt titel="Abgeschlossen">{liste(log.abgeschlossen, "Bestätigte Quests stehen hier.")}</Abschnitt>
      {mitErfolgen && <Abschnitt titel="Erfolge"><ErfolgsListe erfolge={log.erfolge} eigeneItems={eigeneItems} /></Abschnitt>}
    </div>
  )
}

/** Der Skilltree: die Bereiche des Spielpakets mit Stufe und Balken. */
export function SkilltreeBaustein({ stand, bereiche, paketName }: { stand: Spielstand; bereiche: readonly Bereich[]; paketName: string }) {
  const wurzeln = bereiche.filter((b) => !b.eltern)
  return (
    <div className="flex flex-col gap-6">
      <Abschnitt titel={`Im Spiel ${paketName}`}>
        <ul className="flex flex-col gap-4">
          {wurzeln.map((w) => (
            <li key={w.id}>
              <ul className="flex flex-col gap-3">
                <Zeile name={w.name} stand={stand.bereiche[w.id]} />
                {bereiche.filter((b) => b.eltern === w.id).map((k) => <Zeile key={k.id} name={k.name} stand={stand.bereiche[k.id]} eingerueckt />)}
              </ul>
            </li>
          ))}
        </ul>
      </Abschnitt>
    </div>
  )
}

function Avatar({ person }: { person: SpielPerson }) {
  const [kaputt, setKaputt] = useState(false)
  const kuerzel = (person.name ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?"
  return person.bild && !kaputt
    ? <img src={person.bild} alt="" onError={() => setKaputt(true)} className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-amber-500/60" />
    : <span aria-hidden className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-600 to-orange-700 text-xl font-bold text-white">{kuerzel}</span>
}

/** Der Charakter: Bild, Name, Abzeichen, Items und Attribute. */
export function CharakterBaustein({ stand, paketName, person, eigeneErfolge, eigeneItems }: { stand: Spielstand; paketName: string; person?: SpielPerson | null; eigeneErfolge?: readonly Erfolg[]; eigeneItems?: readonly Item[] }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        {person ? <Avatar person={person} /> : <span aria-hidden className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-muted"><UserRound className="h-7 w-7 text-muted-foreground" /></span>}
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{person?.name ?? (person ? "Ohne Namen" : "Gast")}</p>
          <p className="text-sm text-muted-foreground">Stufe {stand.leben.gesamt.stufe} im Leben</p>
        </div>
      </div>
      <AbzeichenUndItems stand={stand} eigeneErfolge={eigeneErfolge} eigeneItems={eigeneItems} />
      <Abschnitt titel="Dein Leben">
        <ul className="flex flex-col gap-3">{stand.leben.attribute.map((a) => <Zeile key={a.id} name={a.name} stand={a.stand} />)}</ul>
      </Abschnitt>
      <Abschnitt titel={`Im Spiel ${paketName}`}>
        <ul className="flex flex-col gap-3">{stand.attribute.map((a) => <Zeile key={a.id} name={a.name} stand={a.stand} />)}</ul>
      </Abschnitt>
    </div>
  )
}

/** Abzeichen und Items, erreicht aus dem Spielstand; im Charakter und im Tagebuch (14.14). */
export function AbzeichenUndItems({ stand, eigeneErfolge, eigeneItems }: { stand: Spielstand; eigeneErfolge?: readonly Erfolg[]; eigeneItems?: readonly Item[] }) {
  const alleErfolge = questLog(stand, eigeneErfolge).erfolge
  const erreicht = alleErfolge.filter((e) => e.erreicht)
  const meineItems = items(alleErfolge, eigeneItems)
  return (
    <>
      <Abschnitt titel="Abzeichen">
        {erreicht.length === 0
          ? <p className="text-sm text-muted-foreground">Dein erstes Abzeichen kommt mit der ersten bestätigten Quest.</p>
          : (
            <ul className="flex flex-wrap gap-3">
              {erreicht.map(({ erfolg }) => (
                <li key={`${erfolg.id}@${erfolg.version}`} className="flex w-20 flex-col items-center gap-1 text-center">
                  <Abzeichen erfolg={erfolg} erreicht gross />
                  <span className="text-xs leading-tight">{erfolg.name}</span>
                </li>
              ))}
            </ul>
          )}
      </Abschnitt>
      <Abschnitt titel="Items">
        {meineItems.length === 0
          ? <p className="text-sm text-muted-foreground">Items bringen Erfolge und abgeschlossene Reihen.</p>
          : (
            <ul className="flex flex-col gap-2">
              {meineItems.map(({ item, von }) => (
                <li key={`${item.id}@${item.version}`} className="flex items-center gap-3 rounded-2xl bg-muted/40 px-3 py-2">
                  <ItemZeichen item={item} gross />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{item.name}</span>
                    <span className="block text-xs text-muted-foreground">{itemPlatzName(item)} · {itemStufe(item).name} · aus „{von}“</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
      </Abschnitt>
    </>
  )
}
